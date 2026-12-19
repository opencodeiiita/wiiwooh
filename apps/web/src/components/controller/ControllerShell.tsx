import type { ReactNode } from "react";
import wiiwoohIconUrl from "../../../../../design/logo/prakhar81980/icon-circle.svg";

export interface ControllerShellProps {
  title: string;
  stepLabel: string;
  tagline?: boolean;
  children: ReactNode;
}

export function WiiwoohLogoMark({ size = "sm" }: { size?: "sm" | "md" }) {
  const dim = size === "md" ? "h-8 w-8" : "h-5 w-5 md:h-6 md:w-6";
  return (
    <img
      src={wiiwoohIconUrl}
      alt="wiiwooh"
      className={`${dim} shrink-0 rounded-full`}
      draggable={false}
    />
  );
}

export function WiiwoohTagline({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 md:gap-1.5 font-sans text-[11px] md:text-[13px] font-semibold tracking-wide text-muted ${className}`}
    >
      <span>
        Swing<span className="text-accent">.</span>
      </span>
      <span>
        Tilt<span className="text-accent">.</span>
      </span>
      <span>
        Play<span className="text-accent">.</span>
      </span>
    </span>
  );
}

function GripRail() {
  return (
    <div
      className="hidden sm:flex w-4 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full border border-white/10 bg-recess py-3"
      aria-hidden="true"
    >
      {Array.from({ length: 10 }).map((_, idx) => (
        <span key={idx} className="h-0.5 w-2 rounded-full bg-white/15" />
      ))}
    </div>
  );
}

export function ControllerShell({
  title,
  stepLabel,
  tagline = true,
  children,
}: ControllerShellProps) {
  return (
    <div className="flex h-dvh w-screen items-center justify-center overflow-hidden bg-bg p-2 sm:p-3 text-ink select-none">
      <div className="flex h-full max-h-[374px] w-full max-w-[828px] flex-col rounded-2xl border border-white/10 bg-surface px-3 py-2 md:px-3.5 md:py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
        <header className="mb-2 md:mb-2.5 flex shrink-0 items-center justify-between gap-2 md:gap-3 px-1 md:px-2">
          <div className="flex min-w-0 items-center gap-2.5 md:gap-5">
            <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
              <WiiwoohLogoMark />
              <span className="font-sans text-sm md:text-base font-bold tracking-tight text-ink">
                wiiwooh
              </span>
            </div>
            <h1 className="truncate font-sans text-xs md:text-base font-bold uppercase tracking-wide text-ink">
              {title}
            </h1>
            {tagline && <WiiwoohTagline className="hidden sm:inline-flex shrink-0" />}
          </div>
          <span className="shrink-0 font-mono text-[10px] md:text-xs font-bold uppercase tracking-wider md:tracking-widest text-muted">
            {stepLabel}
          </span>
        </header>

        <div className="flex min-h-0 flex-1 items-stretch gap-2">
          <GripRail />
          <main className="flex min-h-0 flex-1 flex-col rounded-xl border border-white/10 bg-recess px-3.5 py-3 sm:px-5 sm:py-3.5">
            {children}
          </main>
          <GripRail />
        </div>
      </div>
    </div>
  );
}
