import type { ReactNode } from "react";
import "./controller.css";
import { WiiwoohLogoMark } from "./WiiwoohBrand";

type ControllerShellProps = {
  title?: string;
  step?: string;
  showTagline?: boolean;
  showBrand?: boolean;
  headerCenter?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
};

export function ControllerShell({
  title = "",
  step = "01",
  showTagline = true,
  showBrand = true,
  headerCenter,
  headerRight,
  children,
}: ControllerShellProps) {
  return (
    <div
      className="flex h-dvh w-screen items-center justify-center overflow-hidden bg-[#0D1117] p-2 sm:p-2.5"
      style={{ fontFamily: '"Inter", system-ui, sans-serif' }}
    >
      <div className="relative flex h-full max-h-[358px] w-full max-w-[828px] flex-col rounded-[22px] border border-[#232842] bg-[#121526] p-2.5 shadow-2xl sm:p-3">
        {/* Top Hardware Header */}
        <header className="mb-2 flex min-h-8 shrink-0 items-center justify-between gap-2 px-1.5">
          {showBrand ? (
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2">
                <WiiwoohLogoMark className="size-6 shrink-0" />
                <span
                  className="text-sm font-bold tracking-tight text-white"
                  style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                  wiiwooh
                </span>
              </div>
              {title && (
                <span
                  className="text-xs font-bold tracking-wider text-white uppercase sm:text-sm"
                  style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                  {title}
                </span>
              )}
              {showTagline && (
                <span className="hidden text-xs font-medium text-[#7D859E] sm:inline">
                  Swing<span className="text-[#14D9B5]">.</span> Tilt
                  <span className="text-[#14D9B5]">.</span> Play
                  <span className="text-[#14D9B5]">.</span>
                </span>
              )}
            </div>
          ) : (
            <div aria-hidden="true" className="w-12 shrink-0" />
          )}

          {headerCenter && <div className="flex items-center justify-center">{headerCenter}</div>}

          {headerRight ?? (
            <span
              className="text-[11px] font-bold tracking-widest text-[#7D859E]"
              style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
            >
              PLAYER LINK / {step}
            </span>
          )}
        </header>

        {/* Main Body with Left/Right Grip Rails */}
        <div className="flex min-h-0 flex-1 items-stretch gap-2">
          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full border border-[#232842] bg-[#0D1117] py-3 sm:flex"
          >
            {Array.from({ length: 8 }).map((_, idx) => (
              <span key={idx} className="h-0.5 w-2 rounded-full bg-[#232842]" />
            ))}
          </div>

          <main className="flex min-h-0 flex-1 items-center rounded-[16px] border border-[#232842] bg-[#0D1117] px-3 py-2.5 sm:px-4 sm:py-3">
            {children}
          </main>

          <div
            aria-hidden="true"
            className="hidden w-4 shrink-0 flex-col items-center justify-center gap-1.5 rounded-full border border-[#232842] bg-[#0D1117] py-3 sm:flex"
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
