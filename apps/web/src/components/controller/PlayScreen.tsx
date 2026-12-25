import { ControllerShell } from "./ControllerShell";
import type { PlayerColor } from "./joinUtils";

const PLAYER_HEX: Record<PlayerColor, string> = {
  sky: "#38BDF8",
  orange: "#FB923C",
  green: "#4ADE80",
  pink: "#F472B6",
};

const PLAYER_SLOT: Record<PlayerColor, number> = {
  sky: 1,
  orange: 2,
  green: 3,
  pink: 4,
};

export type PlayScreenProps = {
  playerName: string;
  playerColor: PlayerColor;
  playerSlot?: number;
  disabled?: boolean;
  onFire: () => void;
  onRecenter: () => void;
  onOpenSettings?: () => void;
};

function SettingsGearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function PlayScreen({
  playerName,
  playerColor,
  playerSlot,
  disabled = false,
  onFire,
  onRecenter,
  onOpenSettings,
}: PlayScreenProps) {
  const colorHex = PLAYER_HEX[playerColor] ?? PLAYER_HEX.sky;
  const slot = playerSlot ?? PLAYER_SLOT[playerColor] ?? 1;

  return (
    <ControllerShell
      showBrand={false}
      showTagline={false}
      headerCenter={
        <div className="flex items-center gap-3 rounded-xl border border-[#232842] bg-[#0D1117] px-3 py-1.5">
          <div className="flex items-center gap-1.5 rounded-md border border-[#232842] bg-[#121526] px-2 py-1">
            {[1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                className="size-2 rounded-full border"
                style={
                  idx === slot
                    ? { backgroundColor: colorHex, borderColor: colorHex }
                    : { backgroundColor: "transparent", borderColor: "#2E3557" }
                }
              />
            ))}
          </div>
          <span
            className="text-sm font-bold text-white"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {playerName}
          </span>
        </div>
      }
      headerRight={
        <button
          type="button"
          onClick={onOpenSettings}
          disabled={!onOpenSettings}
          aria-label="Open controller settings"
          className="flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[#232842] bg-[#121526] text-white transition hover:border-[#3A4169] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5] disabled:opacity-50"
        >
          <SettingsGearIcon />
        </button>
      }
    >
      <div className="grid h-full w-full grid-cols-[1fr_auto_1fr] items-stretch gap-3 sm:gap-4">
        {/* Left Thumb Zone: Recenter */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-[#232842] bg-[#121526] p-3 sm:p-4">
          <div aria-hidden="true" className="flex w-full max-w-[140px] flex-col gap-1.5 opacity-30">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="h-0.5 w-full rounded-full bg-[#7D859E]" />
            ))}
          </div>

          <button
            type="button"
            onClick={onRecenter}
            disabled={disabled}
            aria-label="Recenter pointer"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="min-h-14 min-w-[132px] rounded-full border-2 border-[#14D9B5] bg-[#0D1117] px-6 py-3 text-sm font-bold tracking-wider text-[#14D9B5] uppercase shadow-[0_0_16px_rgba(20,217,181,0.2)] transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-16 sm:min-w-[148px]"
          >
            RECENTER
          </button>

          <div aria-hidden="true" className="grid grid-cols-6 gap-1.5 opacity-25">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="size-1 rounded-full bg-[#7D859E]" />
            ))}
          </div>
        </div>

        {/* Center Dead-Space Grip Divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden w-14 flex-col items-center justify-center gap-2 rounded-2xl border border-[#232842] bg-[#121526] px-3 sm:flex"
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="h-0.5 w-full rounded-full bg-[#232842]" />
          ))}
        </div>

        {/* Right Thumb Zone: Oversized Fire Pad */}
        <div className="flex items-center justify-center rounded-2xl border border-[#232842] bg-[#121526] p-2 sm:p-3">
          <div className="flex items-center justify-center rounded-full border-2 border-[#14D9B5]/60 p-1.5 shadow-[0_0_24px_rgba(20,217,181,0.18)]">
            <button
              type="button"
              onClick={onFire}
              disabled={disabled}
              aria-label="Fire"
              style={{
                backgroundColor: colorHex,
                fontFamily: '"Plus Jakarta Sans", sans-serif',
              }}
              className="flex size-36 flex-col items-center justify-center gap-2 rounded-full border-[3px] border-[#0D1117] text-xl font-bold tracking-wider text-[#0D1117] uppercase shadow-lg transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 sm:size-44 sm:text-2xl"
            >
              <span aria-hidden="true" className="size-2.5 rounded-full bg-[#0D1117]" />
              FIRE
            </button>
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
