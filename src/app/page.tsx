import React, { Suspense } from "react";
import { ChatWorkspace } from "@/components/chat-workspace";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
          Загрузка CLAUDE GUIDE…
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
