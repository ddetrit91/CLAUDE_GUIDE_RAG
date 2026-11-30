"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  ExternalLink,
  FolderTree,
  HardDrive,
  Loader2,
  RefreshCw,
  Server,
  Sparkles,
} from "lucide-react";
import { type CollectionMeta } from "@/lib/docs-collections";
import type { KnowledgeStats, SyncRunRecord } from "@/lib/storage/types";
import type { SyncProgressEvent } from "@/lib/sync-service";
import { AppShell } from "./app-shell";

interface NeonDeepHealth {
  branch: string | null;
  postgresConnected: boolean;
  objectStorageConfigured: boolean;
  bucket: string;
  bucketObjectsCount: number | null;
  functionConfigured: boolean;
  functionUrl: string | null;
  functionHealth: {
    ok: boolean;
    status: number;
    data?: {
      counts?: { pages: number; chunks: number; embeddedChunks: number; securityEvents: number };
    } | null;
  } | null;
}

interface SnapshotObjectItem {
  key: string;
  size: number;
  lastModified: string | null;
}

interface KnowledgeStatusResponse {
  hasGeminiApiKey: boolean;
  hasDatabaseUrl: boolean;
  collections: CollectionMeta[];
  stats: KnowledgeStats;
  syncRuns: SyncRunRecord[];
}

export function KnowledgeManager() {
  const [data, setData] = useState<KnowledgeStatusResponse | null>(null);
  const [neonServices, setNeonServices] = useState<NeonDeepHealth | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotObjectItem[]>([]);
  const [archiving, setArchiving] = useState(false);
  const [archiveResult, setArchiveResult] = useState<{
    snapshotKey: string;
    presignedUrl: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState<SyncProgressEvent | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const [statusRes, healthRes, archiveRes] = await Promise.all([
        fetch("/api/knowledge/status"),
        fetch("/api/health?deep=1"),
        fetch("/api/knowledge/archive"),
      ]);
      if (statusRes.ok) {
        const json = (await statusRes.json()) as KnowledgeStatusResponse;
        setData(json);
      }
      if (healthRes.ok) {
        const h = await healthRes.json();
        setNeonServices(h.neonServices ?? null);
      }
      if (archiveRes.ok) {
        const a = await archiveRes.json();
        setSnapshots(Array.isArray(a.objects) ? a.objects : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleArchiveSnapshot = async () => {
    if (archiving) return;
    setArchiving(true);
    try {
      const res = await fetch("/api/knowledge/archive", { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        setArchiveResult({
          snapshotKey: json.snapshotKey,
          presignedUrl: json.presignedUrl,
        });
        await fetchStatus();
      }
    } finally {
      setArchiving(false);
    }
  };

  const startSync = async (mode: "incremental" | "full" | "download-only") => {
    if (syncing) return;
    setSyncing(true);
    setSyncError(null);
    setProgress({
      phase: "index",
      processed: 0,
      total: 221,
      added: 0,
      updated: 0,
      unchanged: 0,
      deleted: 0,
      totalChunks: 0,
      message: "Подключение к code.claude.com/docs/_llms/ru.txt…",
    });

    try {
      const res = await fetch("/api/knowledge/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      if (!res.body) throw new Error("Сервер не вернул поток прогресса");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let evType = "message";
          let dataLine = "";
          for (const line of lines) {
            if (line.startsWith("event:")) evType = line.slice(6).trim();
            if (line.startsWith("data:")) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);
          if (evType === "progress") {
            setProgress(payload as SyncProgressEvent);
          } else if (evType === "error") {
            setSyncError(payload.error ?? "Ошибка синхронизации");
          }
        }
      }
      await fetchStatus();
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : String(err));
    } finally {
      setSyncing(false);
    }
  };

  const stats = data?.stats;
  const pct =
    progress && progress.total > 0
      ? Math.round((progress.processed / progress.total) * 100)
      : 0;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto px-5 py-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                База знаний и обновление документации
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Синхронизация с официальным индексом Anthropic (`code.claude.com/docs/_llms/ru.txt`), локальное хранение по 5 коллекциям в `knowledge/` и инкрементальная векторизация по SHA-256.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncing}
                onClick={() => startSync("download-only")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                Только скачать (.md)
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => startSync("incremental")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                {syncing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Проверить и обновить RAG
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={() => startSync("full")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                Полная переиндексация
              </button>
            </div>
          </div>

          {/* API Key Status Banner */}
          {data && !data.hasGeminiApiKey && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-600/30 bg-amber-500/12 p-4 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <div className="font-semibold text-amber-950 dark:text-amber-100">
                  Требуется GEMINI_API_KEY для генерации векторных эмбеддингов
                </div>
                <p className="text-amber-900/90 dark:text-amber-200/85">
                  Сейчас кнопка «Проверить и обновить RAG» автоматически скачивает и обновляет 221 файл в `knowledge/` и текстовый индекс FTS5 (`download-only`). Добавьте `GEMINI_API_KEY=...` в `.env.local` и перезапустите сервер (или выполните `npm run rag:sync`), чтобы рассчитать 1536-мерные векторы `gemini-embedding-001`.
                </p>
              </div>
            </div>
          )}

          {/* Live Sync Progress */}
          {progress && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">
                  {progress.message}
                </span>
                <span className="font-mono text-[var(--accent)]">
                  {progress.processed}/{progress.total || "?"} ({pct}%)
                </span>
              </div>
              <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-4 font-mono text-[11px] text-[var(--text-muted)]">
                <span>+{progress.added} добавлено</span>
                <span>~{progress.updated} обновлено</span>
                <span>={progress.unchanged} без изменений</span>
                <span>-{progress.deleted} удалено</span>
                <span>{progress.totalChunks} чанков</span>
              </div>
            </motion.div>
          )}

          {syncError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
              {syncError}
            </div>
          )}

          {/* Top Metric Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Страниц скачано</span>
                <FolderTree className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                {loading ? "…" : stats?.totalPages ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                Папка `knowledge/` (5 коллекций)
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Смысловых чанков</span>
                <Database className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                {loading ? "…" : stats?.totalChunks ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                Markdown-секции + код-блоки
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Векторов (1536d)</span>
                <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-[var(--text-primary)]">
                {loading ? "…" : stats?.embeddedChunks ?? 0}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                gemini-embedding-001
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Хранилище векторов</span>
                {stats?.driver === "neon" ? (
                  <Cloud className="h-4 w-4 text-emerald-400" />
                ) : (
                  <HardDrive className="h-4 w-4 text-[var(--accent)]" />
                )}
              </div>
              <div className="mt-2 font-mono text-lg font-semibold text-[var(--text-primary)]">
                {stats?.driver === "neon" ? "Neon pgvector" : "Local SQLite"}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                {stats?.driver === "neon"
                  ? "Подключён к облачному Postgres"
                  : "data/claude-guide.db (FTS5 + Float32)"}
              </div>
            </div>
          </div>

          {/* 5 Collections Table */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
              Разделение базы знаний по тематическим коллекциям
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {data?.collections.map((col) => {
                const counts = stats?.collectionCounts.find(
                  (c) => c.collection === col.id,
                );
                return (
                  <div
                    key={col.id}
                    className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {col.name}
                        </span>
                        <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                          knowledge/{col.id}/
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {col.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>{counts?.pages ?? 0} документов</span>
                      <span>{counts?.chunks ?? 0} чанков</span>
                      <span>{counts?.embeddedChunks ?? 0} векторов</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Neon Cloud Primitives Panel (Postgres + Object Storage + Functions) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <Cloud className="h-4 w-4 text-[var(--accent)]" />
                <span>Сервисы Neon ({neonServices?.branch ?? "local"})</span>
              </div>
              {neonServices?.objectStorageConfigured && (
                <button
                  type="button"
                  disabled={archiving}
                  onClick={handleArchiveSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                >
                  {archiving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                  Архивировать снимок в Neon Object Storage
                </button>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Lakebase Postgres</span>
                  <span
                    className={`font-mono text-[10px] ${
                      stats?.driver === "neon" ? "text-emerald-500" : "text-amber-500"
                    }`}
                  >
                    {stats?.driver === "neon" ? "ACTIVE" : "LOCAL"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  `pgvector` HNSW + `tsvector` GIN гибридный RRF-поиск.
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text-primary)]">Object Storage</span>
                  <span
                    className={`font-mono text-[10px] ${
                      neonServices?.objectStorageConfigured ? "text-emerald-500" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {neonServices?.objectStorageConfigured ? `S3 · ${snapshots.length} снимк.` : "OFF"}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Бакет `{neonServices?.bucket ?? "uploads"}`: снимки базы и экспорт чатов.
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                    <Server className="h-3 w-3 text-[var(--accent)]" />
                    Neon Function (`rag`)
                  </span>
                  <span
                    className={`font-mono text-[10px] ${
                      neonServices?.functionHealth?.ok ? "text-emerald-500" : "text-amber-500"
                    }`}
                  >
                    {neonServices?.functionHealth?.ok ? "200 OK" : "STANDBY"}
                  </span>
                </div>
                <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                  {neonServices?.functionUrl ?? "Не настроена"}
                </p>
              </div>
            </div>

            {archiveResult && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                <span>Снимок сохранён: `{archiveResult.snapshotKey}`</span>
                <a
                  href={archiveResult.presignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                >
                  Скачать (Presigned S3)
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {/* Sync Runs History */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">
              Журнал синхронизаций
            </h2>
            {!data?.syncRuns.length ? (
              <p className="text-xs text-[var(--text-muted)]">Синхронизации ещё не выполнялись.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3 font-medium">ID</th>
                      <th className="py-2 pr-3 font-medium">Режим</th>
                      <th className="py-2 pr-3 font-medium">Статус</th>
                      <th className="py-2 pr-3 font-medium">Изменения</th>
                      <th className="py-2 pr-3 font-medium">Чанки</th>
                      <th className="py-2 font-medium">Завершено</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.syncRuns.map((run) => (
                      <tr
                        key={run.id}
                        className="border-b border-[var(--border-subtle)]/60 text-[var(--text-secondary)]"
                      >
                        <td className="py-2 pr-3 font-mono">#{run.id}</td>
                        <td className="py-2 pr-3 font-mono">{run.mode}</td>
                        <td className="py-2 pr-3">
                          <span
                            className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                              run.status === "completed"
                                ? "text-emerald-400"
                                : run.status === "failed"
                                  ? "text-rose-400"
                                  : "text-amber-400"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {run.status}
                          </span>
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          +{run.addedPages} ~{run.updatedPages} ={run.unchangedPages} -{run.deletedPages}
                        </td>
                        <td className="py-2 pr-3 font-mono">{run.totalChunks}</td>
                        <td className="py-2 font-mono text-[11px]">
                          {run.finishedAt
                            ? new Date(run.finishedAt).toLocaleString("ru-RU")
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
