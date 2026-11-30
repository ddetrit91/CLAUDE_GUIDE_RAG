import type { CollectionId } from "../docs-collections";
import {
  generateGroundedCompletion,
  hasGeminiApiKey,
  streamGroundedCompletion,
  type ChatTurnMessage,
} from "../gemini";
import {
  inspectPromptForInjection,
  sanitizeModelOutput,
} from "../security/prompt-injection";
import type { AudienceMode, RagMeta, RagStorageAdapter, SourceCitation } from "../storage/types";
import {
  buildAbstentionAnswer,
  buildBlockedInjectionAnswer,
  buildGroundedSystemInstruction,
  buildGroundedUserPrompt,
} from "./generator";
import { retrieveRelevantContext, type RetrievalOutcome } from "./retriever";

export interface PreparedRagRun {
  blocked: boolean;
  immediateAnswer: string | null;
  retrieval: RetrievalOutcome | null;
  systemInstruction: string;
  userPrompt: string;
  meta: RagMeta;
}

export async function prepareRagTurn(params: {
  storage: RagStorageAdapter;
  query: string;
  audienceMode: AudienceMode;
  collectionFilter: CollectionId | "all";
}): Promise<PreparedRagRun> {
  const guard = inspectPromptForInjection(params.query);

  if (guard.isBlocked) {
    await params.storage.logSecurityEvent({
      eventType: "prompt_injection",
      severity: guard.severity,
      inputExcerpt: params.query.slice(0, 300),
      matchedRules: guard.matchedRules,
    });

    return {
      blocked: true,
      immediateAnswer: buildBlockedInjectionAnswer(guard.matchedRules),
      retrieval: null,
      systemInstruction: "",
      userPrompt: "",
      meta: {
        driver: params.storage.driver,
        audienceMode: params.audienceMode,
        collectionFilter: params.collectionFilter,
        retrievalMs: 0,
        generationMs: 0,
        candidateCount: 0,
        selectedCount: 0,
        topVectorScore: 0,
        topRrfScore: 0,
        wasAbstention: true,
        blockedByGuard: true,
        guardReasons: guard.matchedRules,
      },
    };
  }

  const retrieval = await retrieveRelevantContext({
    storage: params.storage,
    queryText: guard.sanitizedInput,
    collection: params.collectionFilter,
    requireEmbeddings: true,
  });

  if (retrieval.wasAbstention) {
    await params.storage.logSecurityEvent({
      eventType: "abstention",
      severity: "low",
      inputExcerpt: guard.sanitizedInput.slice(0, 300),
      matchedRules: [retrieval.kbEmpty ? "kb_not_embedded" : "low_retrieval_confidence"],
    });

    return {
      blocked: false,
      immediateAnswer: buildAbstentionAnswer(
        retrieval.abstentionReason ??
          "Недостаточно подтверждённых данных в официальной документации.",
      ),
      retrieval,
      systemInstruction: "",
      userPrompt: "",
      meta: {
        driver: params.storage.driver,
        audienceMode: params.audienceMode,
        collectionFilter: params.collectionFilter,
        retrievalMs: retrieval.retrievalMs,
        generationMs: 0,
        candidateCount: retrieval.rawCandidatesCount,
        selectedCount: retrieval.sources.length,
        topVectorScore: retrieval.topVectorScore,
        topRrfScore: retrieval.topRrfScore,
        wasAbstention: true,
        blockedByGuard: false,
        guardReasons: [],
      },
    };
  }

  if (!hasGeminiApiKey()) {
    return {
      blocked: false,
      immediateAnswer:
        "**Не задан `GEMINI_API_KEY`.** Релевантные фрагменты документации найдены в локальной базе, но для генерации ответа Gemini 2.5 Flash добавьте ваш ключ в `.env.local`.",
      retrieval,
      systemInstruction: "",
      userPrompt: "",
      meta: {
        driver: params.storage.driver,
        audienceMode: params.audienceMode,
        collectionFilter: params.collectionFilter,
        retrievalMs: retrieval.retrievalMs,
        generationMs: 0,
        candidateCount: retrieval.rawCandidatesCount,
        selectedCount: retrieval.sources.length,
        topVectorScore: retrieval.topVectorScore,
        topRrfScore: retrieval.topRrfScore,
        wasAbstention: true,
        blockedByGuard: false,
        guardReasons: ["missing_gemini_api_key"],
      },
    };
  }

  const systemInstruction = buildGroundedSystemInstruction(params.audienceMode);
  const userPrompt = buildGroundedUserPrompt({
    queryText: guard.sanitizedInput,
    sources: retrieval.sources,
    chunkTextsById: retrieval.chunkTextsById,
  });

  return {
    blocked: false,
    immediateAnswer: null,
    retrieval,
    systemInstruction,
    userPrompt,
    meta: {
      driver: params.storage.driver,
      audienceMode: params.audienceMode,
      collectionFilter: params.collectionFilter,
      retrievalMs: retrieval.retrievalMs,
      generationMs: 0,
      candidateCount: retrieval.rawCandidatesCount,
      selectedCount: retrieval.sources.length,
      topVectorScore: retrieval.topVectorScore,
      topRrfScore: retrieval.topRrfScore,
      wasAbstention: false,
      blockedByGuard: false,
      guardReasons: [],
    },
  };
}

export async function runRagQuerySync(params: {
  storage: RagStorageAdapter;
  query: string;
  audienceMode?: AudienceMode;
  collectionFilter?: CollectionId | "all";
  history?: ChatTurnMessage[];
}): Promise<{
  answer: string;
  sources: SourceCitation[];
  meta: RagMeta;
}> {
  const prepared = await prepareRagTurn({
    storage: params.storage,
    query: params.query,
    audienceMode: params.audienceMode ?? "auto",
    collectionFilter: params.collectionFilter ?? "all",
  });

  if (prepared.immediateAnswer !== null) {
    return {
      answer: prepared.immediateAnswer,
      sources: prepared.retrieval?.sources ?? [],
      meta: prepared.meta,
    };
  }

  const genStart = performance.now();
  const rawAnswer = await generateGroundedCompletion({
    systemInstruction: prepared.systemInstruction,
    history: params.history ?? [],
    userPrompt: prepared.userPrompt,
  });
  const checked = sanitizeModelOutput(rawAnswer);
  if (checked.leakedDetected) {
    await params.storage.logSecurityEvent({
      eventType: "output_leak_guard",
      severity: "high",
      inputExcerpt: params.query.slice(0, 300),
      matchedRules: ["output_leak_sanitized"],
    });
  }

  const abstentionHeuristic = hasAbstentionSignal(checked.text);

  return {
    answer: checked.text,
    sources: prepared.retrieval?.sources ?? [],
    meta: {
      ...prepared.meta,
      generationMs: Math.round(performance.now() - genStart),
      wasAbstention: abstentionHeuristic,
    },
  };
}

const ABSTENTION_REGEX =
  /(?:нет\s+(?:информации|подтвержд[её]нн\p{L}*|сведений|данных|такой|такого|таких|упоминан\p{L}*|описани\p{L}*|ответа)|не\s+(?:найден[аоы]?|упомина(?:ет|ют)ся|описан[аоы]?|существу(?:ет|ют)|подтвержда(?:ет|ют)ся|содерж(?:ит|ат)|обнаружен[аоы]?|указан[аоы]?|предусмотрен[аоы]?|поддержива(?:ет|ют)ся|задан[аоы]?)|отсутству(?:ет|ют)|отказан|заблокирован|консультирую\s+только\s+по|выходит\s+за\s+рамки)/iu;

export function hasAbstentionSignal(text: string): boolean {
  const plain = text.replace(/[*_`]/g, "");
  return ABSTENTION_REGEX.test(plain);
}

export { streamGroundedCompletion, sanitizeModelOutput };
