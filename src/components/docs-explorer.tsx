"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  FolderOpen,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
} from "lucide-react";
import { DOC_COLLECTIONS, getCollectionLabel, type CollectionId } from "@/lib/docs-collections";
import type { HybridSearchCandidate, StoredPageSummary } from "@/lib/storage/types";
import { AppShell } from "./app-shell";
import { MarkdownRenderer } from "./markdown-renderer";

interface PageDetailResponse {
  page: StoredPageSummary;
  chunks: Array<{
    id: number;
    chunkIndex: number;
    headingPath: string;
    anchorSlug: string;
    content: string;
    tokenEstimate: number;
    hasEmbedding: boolean;
  }>;
  markdown: string | null;
}

export function DocsExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [collection, setCollection] = useState<CollectionId | "all">("all");
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"browse" | "hybrid" | "keyword">("browse");
  const [pages, setPages] = useState<StoredPageSummary[]>([]);
  const [hits, setHits] = useState<HybridSearchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<PageDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadListOrSearch = useCallback(async (qText: string, col: CollectionId | "all") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/docs/search?q=${encodeURIComponent(qText)}&collection=${encodeURIComponent(col)}&limit=24`,
      );
      if (!res.ok) return;
      const data = await res.json();
      setSearchMode(data.mode ?? "browse");
      if (data.mode === "browse") {
        setPages(data.pages ?? []);
        setHits([]);
      } else {
        setHits(data.results ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const openPageDetail = useCallback(async (slug: string) => {
    setSelectedSlug(slug);
    setDetailLoading(true);
    try {
      const encodedSlug = slug
        .split("/")
        .map((s) => encodeURIComponent(s))
        .join("/");
      const res = await fetch(`/api/docs/${encodedSlug}`);
      if (res.ok) {
        const data = (await res.json()) as PageDetailResponse;
        setDetail(data);
      }
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const slugParam = searchParams.get("slug");
    if (!slugParam) return;
    let cancelled = false;
    const encodedSlug = slugParam
      .split("/")
      .map((s) => encodeURIComponent(s))
      .join("/");
    fetch(`/api/docs/${encodedSlug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PageDetailResponse | null) => {
        if (!cancelled && data) {
          setSelectedSlug(slugParam);
          setDetail(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadListOrSearch(query.trim(), collection);
    }, 180);
    return () => clearTimeout(timer);
  }, [query, collection, loadListOrSearch]);

  const askAiAboutDoc = (title: string, headingPath?: string) => {
    const prompt = headingPath
      ? `Объясни по документации раздел "${title} > ${headingPath}"`
      : `Расскажи подробно по документации про "${title}"`;
    router.push(`/?prompt=${encodeURIComponent(prompt)}`);
  };

  return (
    <AppShell>
      <div className="flex h-full flex-col overflow-hidden">
        {/* Header & Search */}
        <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
          <div className="mx-auto max-w-6xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  Навигатор по официальной документации Claude Code
                </h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  Локальный корпус из 5 коллекций с гибридным поиском (Vector + FTS5 BM25)
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                Режим: {searchMode === "hybrid" ? "Hybrid (Vector + BM25)" : searchMode === "keyword" ? "BM25 Keyword" : "Обзор коллекций"}
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по документации: /compact, PreToolUse, MCP, --worktree, CLAUDE.md…"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {/* Collection Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCollection("all")}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  collection === "all"
                    ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Все коллекции
              </button>
              {DOC_COLLECTIONS.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setCollection(col.id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    collection === col.id
                      ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {col.name}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Split Content Pane */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Results / Pages List */}
          <div className="w-full overflow-y-auto border-r border-[var(--border-subtle)] p-4 lg:w-[440px] lg:shrink-0">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
                Поиск по базе знаний…
              </div>
            ) : query.trim() ? (
              <div className="space-y-2">
                <div className="px-1 text-[11px] font-medium text-[var(--text-muted)]">
                  Найдено фрагментов: {hits.length}
                </div>
                {hits.length === 0 ? (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-xs text-[var(--text-muted)]">
                    По запросу «{query}» ничего не найдено.
                  </div>
                ) : (
                  hits.map((hit) => (
                    <button
                      key={hit.chunkId}
                      type="button"
                      onClick={() => openPageDetail(hit.slug)}
                      className={`flex w-full flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                        selectedSlug === hit.slug
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {hit.title}
                        </span>
                        <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                          {getCollectionLabel(hit.collection)}
                        </span>
                      </div>
                      <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {hit.headingPath}
                      </div>
                      <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {hit.content}
                      </p>
                      <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                        <span>vec={hit.vectorScore.toFixed(3)}</span>
                        <span>bm25={hit.keywordScore.toFixed(2)}</span>
                        <span>rrf={hit.rrfScore.toFixed(4)}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="px-1 text-[11px] font-medium text-[var(--text-muted)]">
                  Локальные документы ({pages.length})
                </div>
                {pages.map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => openPageDetail(p.slug)}
                    className={`flex w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors ${
                      selectedSlug === p.slug
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-[var(--text-primary)]">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span className="truncate">{p.title}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                        {p.chunkCount} чанков
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                      <FolderOpen className="h-3 w-3" />
                      <span>{p.localPath}</span>
                    </div>
                    {p.description && (
                      <p className="line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                        {p.description}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Document Reader Pane */}
          <div className="hidden min-w-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-6 lg:block">
            {!selectedSlug ? (
              <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
                <BookOpen className="mb-3 h-8 w-8 text-[var(--accent)] opacity-80" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Выберите страницу или введите поисковый запрос
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Здесь отображается скачанный локальный Markdown из `knowledge/` и разбитые семантические чанки.
                </p>
              </div>
            ) : detailLoading ? (
              <div className="flex items-center justify-center py-20 text-xs text-[var(--text-muted)]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
                Загрузка документа…
              </div>
            ) : detail ? (
              <motion.div
                key={detail.page.slug}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto max-w-3xl space-y-5"
              >
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
                          {getCollectionLabel(detail.page.collection)}
                        </span>
                        <span className="font-mono">{detail.page.localPath}</span>
                      </div>
                      <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                        {detail.page.title}
                      </h2>
                      {detail.page.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {detail.page.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => askAiAboutDoc(detail.page.title)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Спросить AI
                      </button>
                      <a
                        href={detail.page.webUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        Оригинал
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>

                {detail.markdown ? (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <MarkdownRenderer content={detail.markdown} />
                  </div>
                ) : (
                  <div className="space-y-3">
                    {detail.chunks.map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                      >
                        <div className="mb-2 font-mono text-[11px] text-[var(--accent)]">
                          #{ch.chunkIndex + 1} · {ch.headingPath}
                        </div>
                        <MarkdownRenderer content={ch.content} />
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : null}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
