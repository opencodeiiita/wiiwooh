import type { ReactNode } from "react";

/** The shared shell of every controller screen: header and one panel that fills the phone. */
export default function ControllerFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex h-dvh flex-col gap-2 overflow-hidden px-[max(1rem,env(safe-area-inset-left))] py-2">
      <header className="flex h-12 shrink-0 items-center gap-6">
        <span className="font-pixel text-xs text-accent">wiiwooh</span>
        <h1 className="text-lg font-bold uppercase tracking-wide">{title}</h1>
      </header>
      <section className="min-h-0 flex-1 rounded-3xl border-2 border-white/10 bg-surface p-4">{children}</section>
    </main>
  );
}
