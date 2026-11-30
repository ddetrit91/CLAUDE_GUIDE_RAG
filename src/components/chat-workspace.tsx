"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Download,
  Filter,
  GraduationCap,
  Layers,
  Loader2,
  PanelRight,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { DOC_COLLECTIONS, getCollectionLabel, type CollectionId } from "@/lib/docs-collections";
import type {
  AudienceMode,
  ChatMessageRecord,
  ChatSessionRecord,
  RagMeta,
  SourceCitation,
} from "@/lib/storage/types";
import { AppShell } from "./app-shell";
import { BrandMark } from "./brand-mark";
import { MarkdownRenderer } from "./markdown-renderer";

interface HealthInfo {
  hasGeminiApiKey: boolean;
  driver: "local" | "neon";
  stats?: {
    totalPages: number;
    totalChunks: number;
    embeddedChunks: number;
  };
}

interface ChunkTextEntry {
  chunkId: number;
  content: string;
}

const BEGINNER_PROMPTS = [
  {
    title: "Установка и старт",
    prompt: "Как установить Claude Code на Windows и запустить первую сессию?",
  },
  {
    title: "Память проекта CLAUDE.md",
    prompt: "Что такое CLAUDE.md и как правильно его настроить новичку?",
  },
  {
    title: "Базовые слэш-команды",
    prompt: "Какие основные команды сеанса есть в Claude Code (/clear, /compact, /resume)?",
  },
];

const PRO_PROMPTS = [
  {
    title: "Hooks и PreToolUse",
    prompt: "Как настроить PreToolUse hook в settings.json для блокировки или проверки команд?",
  },
  {
    title: "Подключение MCP-серверов",
    prompt: "Как подключить внешний MCP-сервер в Claude Code и задать scope проекта?",
  },
  {
    title: "Субагенты и Worktrees",
    prompt: "Как запускать параллельных субагентов и изолировать сессии через git worktrees?",
  },
];

function getWorkspaceKey(): string {
  if (typeof window === "undefined") return "default-workspace";
  let key = window.localStorage.getItem("claude-guide-workspace");
  if (!key) {
    key = `ws-${crypto.randomUUID()}`;
    window.localStorage.setItem("claude-guide-workspace", key);
  }
  return key;
}

export function ChatWorkspace() {
  const searchParams = useSearchParams();
  const [workspaceKey, setWorkspaceKey] = useState("default-workspace");
  const [sessions, setSessions] = useState<ChatSessionRecord[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [audienceMode, setAudienceMode] = useState<AudienceMode>("auto");
  const [collectionFilter, setCollectionFilter] = useState<CollectionId | "all">("all");
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [stageLabel, setStageLabel] = useState<string>("");
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectedMessageId, setInspectedMessageId] = useState<string | null>(null);
  const [highlightedChunkId, setHighlightedChunkId] = useState<number | null>(null);
  const [chunkContents, setChunkContents] = useState<Record<number, string>>({});
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportUrl, setExportUrl] = useState<string | null>(null);

  const feedBottomRef = useRef<HTMLDivElement | null>(null);
  const prefillHandledRef = useRef(false);

  const loadSessions = useCallback(async (wsKey: string) => {
    try {
      const res = await fetch(`/api/sessions?workspaceKey=${encodeURIComponent(wsKey)}`);
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions ?? []);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    const ws = getWorkspaceKey();
    setWorkspaceKey(ws);
    loadSessions(ws);
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setHealth(d))
      .catch(() => {});
  }, [loadSessions]);

  useEffect(() => {
    const promptParam = searchParams.get("prompt");
    if (promptParam && !prefillHandledRef.current) {
      prefillHandledRef.current = true;
      setInput(promptParam);
    }
  }, [searchParams]);

  useEffect(() => {
    feedBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, stageLabel]);

  const openSession = async (id: string) => {
    try {
      const res = await fetch(`/api/sessions/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      setActiveSessionId(id);
      setMessages(data.messages ?? []);
      if (data.session?.audienceMode) {
        setAudienceMode(data.session.audienceMode);
      }
      const lastAssistant = [...(data.messages ?? [])]
        .reverse()
        .find((m: ChatMessageRecord) => m.role === "assistant");
      setInspectedMessageId(lastAssistant?.id ?? null);
    } catch {
      // ignore
    }
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setInspectedMessageId(null);
    setHighlightedChunkId(null);
    setExportUrl(null);
  };

  const exportSessionToS3 = async () => {
    if (!activeSessionId || exporting) return;
    setExporting(true);
    setExportUrl(null);
    try {
      const res = await fetch(`/api/sessions/${activeSessionId}/export`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.presignedUrl) {
          setExportUrl(data.presignedUrl);
        } else if (data.markdown) {
          const blob = new Blob([data.markdown], { type: "text/markdown;charset=utf-8" });
          setExportUrl(URL.createObjectURL(blob));
        }
      }
    } finally {
      setExporting(false);
    }
  };

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    if (activeSessionId === id) {
      startNewChat();
    }
    loadSessions(workspaceKey);
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isStreaming) return;

    setInput("");
    setIsStreaming(true);
    setStageLabel("Подготовка RAG-запроса…");

    const userMsgId = `temp-user-${Date.now()}`;
    const assistantMsgId = `temp-assistant-${Date.now()}`;

    const userMsg: ChatMessageRecord = {
      id: userMsgId,
      sessionId: activeSessionId ?? "pending",
      role: "user",
      content: query,
      sources: [],
      ragMeta: null,
      createdAt: new Date().toISOString(),
    };

    const initialAssistant: ChatMessageRecord = {
      id: assistantMsgId,
      sessionId: activeSessionId ?? "pending",
      role: "assistant",
      content: "",
      sources: [],
      ragMeta: null,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, initialAssistant]);
    setInspectedMessageId(assistantMsgId);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId ?? undefined,
          workspaceKey,
          message: query,
          audienceMode,
          collectionFilter,
        }),
      });

      if (!response.body) {
        throw new Error("Пустой поток ответа от сервера");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const applyAssistantUpdate = (
        updater: (prev: ChatMessageRecord) => ChatMessageRecord,
      ) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? updater(m) : m)),
        );
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let eventType = "message";
          let dataLine = "";
          for (const line of lines) {
            if (line.startsWith("event:")) eventType = line.slice(6).trim();
            if (line.startsWith("data:")) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventType === "session" && payload.sessionId) {
            setActiveSessionId(payload.sessionId);
          } else if (eventType === "stage") {
            setStageLabel(payload.label ?? "");
          } else if (eventType === "sources") {
            const incomingSources: SourceCitation[] = payload.sources ?? [];
            const incomingChunks: ChunkTextEntry[] = payload.chunks ?? [];
            if (incomingChunks.length > 0) {
              setChunkContents((prev) => {
                const next = { ...prev };
                for (const ch of incomingChunks) {
                  next[ch.chunkId] = ch.content;
                }
                return next;
              });
            }
            applyAssistantUpdate((m) => ({ ...m, sources: incomingSources }));
          } else if (eventType === "meta") {
            applyAssistantUpdate((m) => ({ ...m, ragMeta: payload as RagMeta }));
          } else if (eventType === "delta") {
            applyAssistantUpdate((m) => ({
              ...m,
              content: m.content + (payload.text ?? ""),
            }));
          } else if (eventType === "replace") {
            applyAssistantUpdate((m) => ({ ...m, content: payload.text ?? m.content }));
          } else if (eventType === "done") {
            if (payload.meta) {
              applyAssistantUpdate((m) => ({ ...m, ragMeta: payload.meta as RagMeta }));
            }
            if (payload.sessionId) {
              setActiveSessionId(payload.sessionId);
            }
          } else if (eventType === "error") {
            applyAssistantUpdate((m) => ({
              ...m,
              content: `**Ошибка выполнения:** ${payload.error ?? "Неизвестная ошибка"}`,
            }));
          }
        }
      }
      await loadSessions(workspaceKey);
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: `**Ошибка соединения:** ${err instanceof Error ? err.message : String(err)}`,
              }
            : m,
        ),
      );
    } finally {
      setIsStreaming(false);
      setStageLabel("");
    }
  };

  const inspectedMessage = useMemo(() => {
    if (inspectedMessageId) {
      const found = messages.find((m) => m.id === inspectedMessageId);
      if (found) return found;
    }
    return [...messages].reverse().find((m) => m.role === "assistant") ?? null;
  }, [inspectedMessageId, messages]);

  const handleCitationClick = (messageId: string, citationId: string, sources: SourceCitation[]) => {
    const match = sources.find((s) => s.citationId === citationId);
    setInspectedMessageId(messageId);
    setHighlightedChunkId(match?.chunkId ?? null);
    setInspectorOpen(true);
  };

  const sidebarHistory = (
    <div className="space-y-2">
      <button
        type="button"
        onClick={startNewChat}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
      >
        <Plus className="h-3.5 w-3.5" />
        Новый диалог
      </button>

      <div className="pt-2">
        <div className="px-2 pb-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          История диалогов
        </div>
        {sessions.length === 0 ? (
          <p className="px-2 py-2 text-xs text-[var(--text-muted)]">
            История пуста — задайте первый вопрос.
          </p>
        ) : (
          <div className="space-y-0.5">
            {sessions.map((s) => {
              const active = activeSessionId === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => openSession(s.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") openSession(s.id);
                  }}
                  className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                    active
                      ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="truncate">{s.title}</span>
                  <button
                    type="button"
                    onClick={(e) => deleteSession(s.id, e)}
                    aria-label="Удалить диалог"
                    className="opacity-0 rounded p-1 text-[var(--text-muted)] transition-opacity hover:bg-[var(--bg-surface)] hover:text-rose-400 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const needsSetupBanner =
    health && (!health.hasGeminiApiKey || (health.stats?.embeddedChunks ?? 0) === 0);

  return (
    <AppShell sidebarExtra={sidebarHistory}>
      <div className="flex h-full overflow-hidden">
        {/* Main Chat Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Top Controls Bar */}
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 px-4 py-2.5 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              {/* Audience Switcher */}
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-0.5">
                {(
                  [
                    { id: "auto", label: "Авто", icon: Sparkles },
                    { id: "beginner", label: "Новичок", icon: GraduationCap },
                    { id: "pro", label: "Опытный", icon: Terminal },
                  ] as const
                ).map((mode) => {
                  const active = audienceMode === mode.id;
                  const Icon = mode.icon;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setAudienceMode(mode.id)}
                      className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="audience-pill"
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                          className="absolute inset-0 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)]"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-3 w-3 ${
                          active ? "text-[var(--accent)]" : ""
                        }`}
                      />
                      <span className="relative z-10">{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Collection Filter */}
              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1">
                <Filter className="h-3 w-3 text-[var(--accent)]" />
                <select
                  aria-label="Фильтр коллекции документации"
                  value={collectionFilter}
                  onChange={(e) =>
                    setCollectionFilter(e.target.value as CollectionId | "all")
                  }
                  className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="all" className="bg-[var(--bg-surface)]">
                    Вся база (221 стр.)
                  </option>
                  {DOC_COLLECTIONS.map((col) => (
                    <option key={col.id} value={col.id} className="bg-[var(--bg-surface)]">
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeSessionId && messages.length > 0 && (
                exportUrl ? (
                  <a
                    href={exportUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Скачать MD (S3)</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={exportSessionToS3}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  >
                    {exporting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                    )}
                    <span className="hidden sm:inline">Экспорт</span>
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setInspectorOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  inspectorOpen
                    ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                <PanelRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Инспектор RAG</span>
              </button>
            </div>
          </header>

          {/* Setup warning if API key or embeddings missing */}
          {needsSetupBanner && (
            <div className="border-b border-amber-600/25 bg-amber-500/12 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  {!health.hasGeminiApiKey
                    ? "В .env.local не задан GEMINI_API_KEY — добавьте ключ и запустите векторизацию для ответов по RAG."
                    : `Скачано ${health.stats?.totalPages ?? 0} документов, но векторные эмбеддинги ещё не созданы.`}
                </span>
              </div>
              <Link
                href="/knowledge"
                className="font-semibold text-[var(--accent)] underline underline-offset-2"
              >
                Открыть Базу знаний
              </Link>
            </div>
          )}

          {/* Chat Feed */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28 }}
                  className="pt-4 sm:pt-8"
                >
                  {/* Hero block */}
                  <div className="relative mb-8">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-10 left-0 h-32 w-64 rounded-full bg-[var(--accent)] opacity-10 blur-3xl"
                    />
                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-secondary)]">
                      <BrandMark size={16} />
                      <span>Strict Grounded RAG · code.claude.com/docs/ru</span>
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                      Консультант по официальной документации Claude Code
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                      Перед каждым ответом система выполняет гибридный поиск (векторные эмбеддинги + BM25) по скачанным разделам Anthropic, цитирует точные фрагменты и никогда не выдумывает несуществующие флаги или функции.
                    </p>
                  </div>

                  {/* Curated starter prompts */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                        <GraduationCap className="h-4 w-4 text-[var(--accent)]" />
                        <span>Для новичков</span>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {BEGINNER_PROMPTS.map((item) => (
                          <button
                            key={item.title}
                            type="button"
                            onClick={() => {
                              setAudienceMode("beginner");
                              sendMessage(item.prompt);
                            }}
                            className="flex w-full flex-col rounded-lg border border-transparent bg-[var(--bg-elevated)] px-3 py-2 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                          >
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {item.title}
                            </span>
                            <span className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                              {item.prompt}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                        <Terminal className="h-4 w-4 text-[var(--accent)]" />
                        <span>Для опытных разработчиков</span>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {PRO_PROMPTS.map((item) => (
                          <button
                            key={item.title}
                            type="button"
                            onClick={() => {
                              setAudienceMode("pro");
                              sendMessage(item.prompt);
                            }}
                            className="flex w-full flex-col rounded-lg border border-transparent bg-[var(--bg-elevated)] px-3 py-2 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
                          >
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {item.title}
                            </span>
                            <span className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
                              {item.prompt}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                messages.map((msg) => {
                  if (msg.role === "user") {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-end"
                      >
                        <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm leading-relaxed text-[var(--text-primary)]">
                          {msg.content}
                        </div>
                      </motion.div>
                    );
                  }

                  const meta = msg.ragMeta;
                  const isLast = msg.id === messages[messages.length - 1]?.id;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
                    >
                      {/* Assistant meta header */}
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                        <div className="flex items-center gap-2">
                          <BrandMark size={18} />
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            Claude Guide
                          </span>
                          {meta?.blockedByGuard ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-400">
                              <ShieldAlert className="h-3 w-3" />
                              Prompt Injection Blocked
                            </span>
                          ) : meta?.wasAbstention ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                              <AlertTriangle className="h-3 w-3" />
                              Нет в документации (Честный отказ)
                            </span>
                          ) : meta ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                              <CheckCircle2 className="h-3 w-3" />
                              Grounded RAG · {msg.sources.length} ист.
                            </span>
                          ) : null}
                        </div>

                        {meta && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedMessageId(msg.id);
                              setInspectorOpen(true);
                            }}
                            className="font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)]"
                          >
                            {meta.retrievalMs}ms поиск · {meta.generationMs}ms ответ
                          </button>
                        )}
                      </div>

                      {/* Streaming stage */}
                      {isStreaming && isLast && stageLabel && !msg.content && (
                        <div className="flex items-center gap-2 py-2 text-xs text-[var(--text-secondary)]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
                          <span>{stageLabel}</span>
                        </div>
                      )}

                      {msg.content && (
                        <MarkdownRenderer
                          content={msg.content}
                          onCitationClick={(citeId) =>
                            handleCitationClick(msg.id, citeId, msg.sources)
                          }
                        />
                      )}

                      {/* Sources Cards */}
                      {msg.sources.length > 0 && (
                        <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                            <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>Использованные разделы официальной документации</span>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {msg.sources.map((src) => (
                              <div
                                key={src.citationId}
                                className="group flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 transition-colors hover:border-[var(--border-strong)]"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCitationClick(msg.id, src.citationId, msg.sources)
                                    }
                                    className="text-left"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                                        {src.citationId}
                                      </span>
                                      <span className="line-clamp-1 text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                                        {src.title}
                                      </span>
                                    </div>
                                    <div className="mt-1 line-clamp-1 font-mono text-[10px] text-[var(--text-muted)]">
                                      {src.headingPath}
                                    </div>
                                  </button>

                                  <a
                                    href={src.deepUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Открыть на code.claude.com"
                                    className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]"
                                  >
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  </a>
                                </div>

                                <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                                  <span>{getCollectionLabel(src.collection)}</span>
                                  <span className="font-mono">
                                    vec {src.vectorScore.toFixed(2)} · rrf {src.rrfScore.toFixed(3)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })
              )}
              <div ref={feedBottomRef} />
            </div>
          </div>

          {/* Input Composer */}
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-3 backdrop-blur-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="mx-auto max-w-3xl"
            >
              <div className="flex items-end gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-2 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-ring)]">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Спросите про команды, hooks, CLAUDE.md, скиллы, MCP или настройки…"
                  className="max-h-36 min-h-[38px] w-full resize-none bg-transparent px-2 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isStreaming || !input.trim()}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {isStreaming ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">Отправить</span>
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>Ответ формируется строго по найденным чанкам документации.</span>
                <span className="font-mono">Enter — отправить · Shift+Enter — перенос</span>
              </div>
            </form>
          </div>
        </div>

        {/* Right RAG Inspector Drawer */}
        <AnimatePresence>
          {inspectorOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 380, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="hidden h-full shrink-0 overflow-hidden border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] xl:flex xl:flex-col"
            >
              <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[var(--accent)]" />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    RAG Trace & Контекст
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                {!inspectedMessage ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Отправьте сообщение или кликните по любому `[S#]` бейджу, чтобы увидеть векторные оценки, BM25-совпадения и точные фрагменты, переданные модели.
                  </p>
                ) : (
                  <>
                    {inspectedMessage.ragMeta && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--text-muted)]">Драйвер БД</span>
                          <span className="font-mono font-medium">
                            {inspectedMessage.ragMeta.driver}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--text-muted)]">Prompt Guard</span>
                          <span
                            className={`inline-flex items-center gap-1 font-mono ${
                              inspectedMessage.ragMeta.blockedByGuard
                                ? "text-rose-400"
                                : "text-emerald-400"
                            }`}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            {inspectedMessage.ragMeta.blockedByGuard ? "BLOCKED" : "PASS"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--text-muted)]">Top Cosine Similarity</span>
                          <span className="font-mono">
                            {inspectedMessage.ragMeta.topVectorScore.toFixed(4)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--text-muted)]">Top RRF Score</span>
                          <span className="font-mono">
                            {inspectedMessage.ragMeta.topRrfScore.toFixed(5)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--text-muted)]">Кандидаты / Топ</span>
                          <span className="font-mono">
                            {inspectedMessage.ragMeta.candidateCount} →{" "}
                            {inspectedMessage.ragMeta.selectedCount}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                        <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Извлечённые фрагменты ({inspectedMessage.sources.length})</span>
                      </div>

                      {inspectedMessage.sources.map((src) => {
                        const fullText = chunkContents[src.chunkId] ?? src.excerpt;
                        const isHighlighted = highlightedChunkId === src.chunkId;
                        return (
                          <div
                            key={src.chunkId}
                            className={`rounded-lg border p-3 text-xs transition-colors ${
                              isHighlighted
                                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[var(--accent)]">
                                [{src.citationId}] {src.title}
                              </span>
                              <a
                                href={src.deepUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            </div>
                            <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                              {src.headingPath}
                            </div>
                            <div className="mt-2 whitespace-pre-wrap rounded bg-[var(--bg-surface)] p-2 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)] max-h-48 overflow-y-auto">
                              {fullText}
                            </div>
                            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                              <span>cos={src.vectorScore.toFixed(3)}</span>
                              <span>bm25={src.keywordScore.toFixed(2)}</span>
                              <span>rrf={src.rrfScore.toFixed(4)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
