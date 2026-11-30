"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpen,
  Command,
  Database,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { CommandPalette } from "./command-palette";
import { useTheme } from "./theme-provider";

interface HealthSummary {
  ok: boolean;
  driver: "local" | "neon";
  hasGeminiApiKey: boolean;
  stats?: {
    totalPages: number;
    totalChunks: number;
    embeddedChunks: number;
  };
}

const NAV_ITEMS = [
  { href: "/", label: "AI-консультант", icon: MessageSquare },
  { href: "/docs", label: "Документация", icon: BookOpen },
  { href: "/knowledge", label: "База знаний", icon: Database },
  { href: "/evals", label: "Тесты и защита", icon: ShieldCheck },
];

export function AppShell({
  children,
  sidebarExtra,
}: {
  children: React.ReactNode;
  sidebarExtra?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [health, setHealth] = useState<HealthSummary | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const renderSidebarBody = () => (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <div className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Claude Guide
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              Official RAG Docs
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] lg:hidden"
          aria-label="Закрыть меню"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick search button */}
      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3.5 w-3.5 text-[var(--accent)]" />
            Быстрый поиск…
          </span>
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="space-y-0.5 px-3 py-3" aria-label="Основная навигация">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                isActive
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
                />
              )}
              <Icon
                className={`relative z-10 h-4 w-4 ${
                  isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Optional slot for chat sessions */}
      <div className="min-h-0 flex-1 overflow-y-auto border-t border-[var(--border-subtle)] px-3 py-2">
        {sidebarExtra}
      </div>

      {/* Footer status & theme toggle */}
      <div className="border-t border-[var(--border-subtle)] p-3">
        <div className="mb-2.5 flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[11px]">
          <div className="flex flex-col">
            <span className="font-medium text-[var(--text-primary)]">
              {health ? `${health.stats?.totalPages ?? 0} док.` : "База…"} ·{" "}
              {health?.driver === "neon" ? "Neon" : "Local SQLite"}
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {!health
                ? "Проверка индекса…"
                : health.stats?.embeddedChunks
                  ? `${health.stats.embeddedChunks} векторов`
                  : "Ожидает эмбеддинги"}
            </span>
          </div>
          <span
            className={`h-2 w-2 rounded-full ${
              health?.hasGeminiApiKey && (health?.stats?.embeddedChunks ?? 0) > 0
                ? "bg-emerald-500"
                : "bg-amber-500"
            }`}
            title={
              health?.hasGeminiApiKey
                ? "Gemini API подключён"
                : "Добавьте GEMINI_API_KEY в .env.local"
            }
          />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            {theme === "dark" ? (
              <Moon className="h-3.5 w-3.5 text-[var(--accent)]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[var(--accent)]" />
            )}
            {theme === "dark" ? "Тёмная тема" : "Светлая тема"}
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {theme === "dark" ? "Dark" : "Light"}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-canvas)]">
      {/* Desktop Left Rail */}
      <aside className="hidden w-[268px] shrink-0 border-r border-[var(--border-subtle)] lg:block">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 h-full w-[276px] border-r border-[var(--border-strong)]">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile header bar */}
        <div className="flex h-12 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Открыть навигацию"
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <BrandMark size={20} />
            <span className="text-sm font-semibold">Claude Guide</span>
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Поиск"
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <Command className="h-4 w-4" />
          </button>
        </div>

        <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
