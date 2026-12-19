import type { ReactNode } from "react";

interface ControllerShellProps {
  stepTitle: string;
  stepLabel: string;
  tagline?: string;
  children: ReactNode;
}

export default function ControllerShell({
  stepTitle,
  stepLabel,
  tagline,
  children,
}: ControllerShellProps) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-bg p-1.5 sm:p-2.5 text-ink select-none">
      <div className="relative flex h-full max-h-[374px] w-full max-w-[832px] flex-col rounded-[22px] border border-[#232842] bg-[#0d1117] px-3 py-2 shadow-[0_18px_48px_rgba(0,0,0,0.65)] sm:px-4 sm:py-2.5">
        {/* Top hardware header */}
        <header className="flex shrink-0 items-center justify-between gap-2 pb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-[#5b4bff] text-[11px] font-bold text-white shadow-[0_0_12px_rgba(91,75,255,0.55)]"
            >
              w
            </span>
            <span className="font-sans text-sm font-bold tracking-tight text-white">wiiwooh</span>
            <span className="ml-1 truncate font-sans text-xs font-bold tracking-wide text-white/95 uppercase sm:ml-2 sm:text-sm">
              {stepTitle}
            </span>
            {tagline && (
              <span className="hidden text-xs font-medium text-muted sm:inline">
                {tagline}
              </span>
            )}
          </div>
          <span className="shrink-0 font-mono text-[11px] font-bold tracking-wider text-muted uppercase">
            {stepLabel}
          </span>
        </header>

        {/* Handheld body with left/right grip rails and recessed screen */}
        <div className="flex min-h-0 flex-1 items-stretch gap-2">
          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col justify-between rounded-full border border-[#232842] bg-recess py-3 sm:flex"
          >
            <div className="mx-auto flex flex-col gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-0.5 w-2 rounded-full bg-[#2a3152]" />
              ))}
            </div>
            <div className="mx-auto flex flex-col gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-0.5 w-2 rounded-full bg-[#2a3152]" />
              ))}
            </div>
          </div>

          <main className="flex min-h-0 flex-1 items-center rounded-2xl border border-[#232842] bg-[#121526] p-3 sm:px-5 sm:py-3.5">
            {children}
          </main>

          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col justify-between rounded-full border border-[#232842] bg-recess py-3 sm:flex"
          >
            <div className="mx-auto flex flex-col gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-0.5 w-2 rounded-full bg-[#2a3152]" />
              ))}
            </div>
            <div className="mx-auto flex flex-col gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-0.5 w-2 rounded-full bg-[#2a3152]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
