"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Database,
  MessageSquare,
  Search,
  ShieldCheck,
  ArrowUpRight,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { getCollectionLabel } from "@/lib/docs-collections";

interface SearchHit {
  chunkId: number;
  slug: string;
  title: string;
  collection: string;
  headingPath: string;
  webUrl: string;
  content: string;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setQuery("");
    setHits([]);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/docs/search?q=${encodeURIComponent(trimmed)}&limit=6`,
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setHits(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        if (!cancelled) setHits([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const navigate = (href: string) => {
    handleClose();
    router.push(href);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--accent)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (!next.trim()) setHits([]);
                }}
                placeholder="Быстрый переход или поиск по документации Claude Code…"
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Закрыть палитру"
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {!query.trim() && (
                <div className="space-y-1">
                  <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                    Разделы приложения
                  </div>
                  {[
                    { href: "/", label: "AI-чат консультант", icon: MessageSquare, hint: "RAG чат с источниками" },
                    { href: "/docs", label: "Поиск по документации", icon: BookOpen, hint: "221 официальная страница" },
                    { href: "/knowledge", label: "База знаний и Sync", icon: Database, hint: "Коллекции и обновление" },
                    { href: "/evals", label: "Тесты и защита", icon: ShieldCheck, hint: "5 тестов на галлюцинации" },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => navigate(item.href)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--bg-hover)]"
                      >
                        <span className="flex items-center gap-2.5 font-medium text-[var(--text-primary)]">
                          <Icon className="h-4 w-4 text-[var(--accent)]" />
                          {item.label}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">{item.hint}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {query.trim() && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                    <span>Фрагменты документации</span>
                    {loading && <span>Поиск…</span>}
                  </div>
                  {!loading && hits.length === 0 && (
                    <div className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                      Ничего не найдено по запросу «{query}».
                    </div>
                  )}
                  {hits.map((hit) => (
                    <button
                      key={hit.chunkId}
                      type="button"
                      onClick={() => navigate(`/docs?slug=${encodeURIComponent(hit.slug)}`)}
                      className="flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {hit.title}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                          {getCollectionLabel(hit.collection)}
                          <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                      <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                        {hit.headingPath}
                      </div>
                      <div className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {hit.content}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
              <span>Hybrid Search (Vector + FTS5)</span>
              <span>Esc — закрыть</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
