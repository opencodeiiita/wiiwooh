import { ControllerShell } from "./ControllerShell";
import type { PlayerColor } from "./joinUtils";
import { getPlayerSlotMeta, ORDERED_PLAYER_SLOTS } from "./controllerMeta";

export type PlayScreenProps = {
  playerName: string;
  playerColor: PlayerColor;
  onFire: () => void;
  onRecenter: () => void;
  onOpenSettings?: () => void;
  disabled?: boolean;
};

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function PlayScreen({
  playerName,
  playerColor,
  onFire,
  onRecenter,
  onOpenSettings,
  disabled = false,
}: PlayScreenProps) {
  const slot = getPlayerSlotMeta(playerColor);
  const displayName = playerName.trim() || "Player";

  return (
    <ControllerShell
      showBrand={false}
      showTagline={false}
      headerCenter={
        <div className="flex items-center gap-3 rounded-xl border border-[#232842] bg-recess px-3.5 py-1.5">
          <div className="flex items-center gap-2 rounded-md border border-[#232842] bg-bg px-2.5 py-1">
            {ORDERED_PLAYER_SLOTS.map((color) => {
              const isActive = color === playerColor;
              return (
                <span
                  key={color}
                  className="size-2.5 rounded-full border"
                  style={
                    isActive
                      ? { backgroundColor: slot.hex, borderColor: slot.hex }
                      : { backgroundColor: "transparent", borderColor: "#2E3554" }
                  }
                />
              );
            })}
          </div>
          <span className="truncate font-sans text-sm font-bold text-ink">{displayName}</span>
        </div>
      }
      rightSlot={
        onOpenSettings ? (
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open controller settings"
            className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[#232842] bg-surface text-ink transition-colors hover:border-[#7C8CFF] hover:text-white active:scale-95"
          >
            <GearIcon />
          </button>
        ) : (
          <span className="font-mono text-[11px] font-bold tracking-widest text-muted">
            LIVE
          </span>
        )
      }
    >
      <div className="grid h-full w-full grid-cols-[minmax(0,1fr)_56px_minmax(0,1.25fr)] items-stretch gap-2.5 sm:grid-cols-[minmax(0,1fr)_88px_minmax(0,1.2fr)] sm:gap-4">
        {/* Left Thumb Bay: Recenter */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-[#232842] bg-recess px-3 py-3">
          {/* Molded tactile ridges */}
          <div aria-hidden="true" className="flex w-full max-w-[160px] flex-col gap-1 opacity-45">
            {Array.from({ length: 4 }).map((_, idx) => (
              <span key={idx} className="h-0.5 w-full rounded-full bg-[#232842]" />
            ))}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={onRecenter}
            className="flex min-h-14 min-w-[132px] cursor-pointer items-center justify-center rounded-full border-2 border-[#14D9B5] bg-bg px-5 py-3 font-sans text-sm font-bold tracking-wider text-[#14D9B5] uppercase shadow-[0_0_18px_rgba(20,217,181,0.18)] transition-transform hover:bg-[#14D9B5]/10 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-16 sm:min-w-[150px]"
          >
            RECENTER
          </button>

          {/* Speaker dot grille */}
          <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 opacity-60">
            {Array.from({ length: 12 }).map((_, idx) => (
              <span key={idx} className="size-1 rounded-full border border-[#2E3554]" />
            ))}
          </div>
        </div>

        {/* Center Separator Spacer (prevents accidental left/right taps) */}
        <div
          aria-hidden="true"
          className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#232842] bg-recess px-2 py-4"
        >
          {Array.from({ length: 9 }).map((_, idx) => (
            <span key={idx} className="h-0.5 w-full max-w-[36px] rounded-full bg-[#232842]" />
          ))}
        </div>

        {/* Right Thumb Bay: Oversized FIRE Trigger */}
        <div className="flex items-center justify-center rounded-2xl border border-[#232842] bg-recess p-2">
          <div className="relative flex size-[186px] items-center justify-center rounded-full border-2 border-[#14D9B5]/70 bg-bg p-2 shadow-[0_0_26px_rgba(20,217,181,0.22)] sm:size-[206px]">
            <button
              type="button"
              disabled={disabled}
              onClick={onFire}
              aria-label="Fire action"
              style={{ backgroundColor: slot.hex }}
              className="relative flex size-full min-h-12 min-w-12 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full border-2 border-[#0D1117]/75 font-sans text-2xl font-bold tracking-wider text-[#0D1117] uppercase shadow-inner transition-transform hover:brightness-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span aria-hidden="true" className="size-2.5 rounded-full bg-[#0D1117]" />
              <span>FIRE</span>
            </button>
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
