import type { ReactNode } from "react";
import "./controller.css";
import { WiiwoohLogoMark } from "./WiiwoohBrand";

type ControllerShellProps = {
  title?: string;
  step?: string;
  showTagline?: boolean;
  showBrand?: boolean;
  headerCenter?: ReactNode;
  rightSlot?: ReactNode;
  children: ReactNode;
};

export function ControllerShell({
  title,
  step,
  showTagline = true,
  showBrand = true,
  headerCenter,
  rightSlot,
  children,
}: ControllerShellProps) {
  return (
    <div
      className="flex h-dvh w-screen items-center justify-center overflow-hidden bg-bg p-1.5 sm:p-2"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      <div className="relative flex h-full max-h-[366px] w-full max-w-[828px] flex-col rounded-[22px] border border-[#232842] bg-recess p-2 shadow-2xl sm:p-2.5">
        {/* Top Hardware Header */}
        <header className="mb-1.5 flex min-h-12 shrink-0 items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {showBrand && (
              <div className="flex shrink-0 items-center gap-2">
                <WiiwoohLogoMark className="size-6 shrink-0" />
                <span className="font-sans text-sm font-bold tracking-tight text-ink">
                  wiiwooh
                </span>
              </div>
            )}
            {title && (
              <span className="truncate font-sans text-xs font-bold tracking-wider text-ink uppercase sm:text-sm">
                {title}
              </span>
            )}
            {showTagline && !headerCenter && (
              <span className="hidden text-xs font-medium text-muted md:inline">
                Swing<span className="text-[#14D9B5]">.</span> Tilt
                <span className="text-[#14D9B5]">.</span> Play
                <span className="text-[#14D9B5]">.</span>
              </span>
            )}
          </div>

          {headerCenter && (
            <div className="flex min-w-0 items-center justify-center">{headerCenter}</div>
          )}

          <div className="flex shrink-0 items-center justify-end">
            {rightSlot ?? (
              <span className="font-mono text-[11px] font-bold tracking-widest text-muted">
                PLAYER LINK / {step ?? "01"}
              </span>
            )}
          </div>
        </header>

        {/* Main Body with Left/Right Grip Rails */}
        <div className="flex min-h-0 flex-1 items-stretch gap-2">
          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full border border-[#232842] bg-bg py-3 sm:flex"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <span key={idx} className="h-0.5 w-2 rounded-full bg-[#232842]" />
            ))}
          </div>

          <main className="flex min-h-0 flex-1 items-center overflow-hidden rounded-[16px] border border-[#232842] bg-bg px-3 py-2 sm:px-4 sm:py-2.5">
            {children}
          </main>

          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full border border-[#232842] bg-bg py-3 sm:flex"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <span key={idx} className="h-0.5 w-2 rounded-full bg-[#232842]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
