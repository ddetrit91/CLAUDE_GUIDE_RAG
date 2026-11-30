import React, { Suspense } from "react";
import { DocsExplorer } from "@/components/docs-explorer";

export default function DocsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
          Загрузка документации…
        </div>
      }
    >
      <DocsExplorer />
    </Suspense>
  );
}
