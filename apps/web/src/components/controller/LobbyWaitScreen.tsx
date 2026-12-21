import { ControllerShell } from "./ControllerShell";
import type { PlayerColor } from "./joinUtils";
import {
  formatRoomCodeSpaced,
  getPlayerSlotMeta,
  ORDERED_PLAYER_SLOTS,
} from "./controllerMeta";

export type LobbyWaitScreenProps = {
  roomCode: string;
  playerName: string;
  playerColor: PlayerColor;
  motionReady?: boolean;
  onOpenSettings?: () => void;
};

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function LobbyWaitScreen({
  roomCode,
  playerName,
  playerColor,
  motionReady = true,
  onOpenSettings,
}: LobbyWaitScreenProps) {
  const slot = getPlayerSlotMeta(playerColor);
  const initial = (playerName.trim()[0] ?? "P").toUpperCase();
  const displayName = (playerName.trim() || "Player").toUpperCase();

  return (
    <ControllerShell
      title="ROOM LINKED"
      showTagline={false}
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
            {slot.slotLabel}
          </span>
        )
      }
    >
      <div className="grid w-full grid-cols-[180px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-6">
        {/* Left Player Cartridge Card */}
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#232842] bg-recess p-3 sm:p-4">
          <div className="flex size-20 items-center justify-center rounded-2xl border border-[#232842] bg-bg sm:size-24">
            <span
              className="flex size-14 items-center justify-center rounded-full font-sans text-2xl font-bold text-[#0D1117] shadow-md sm:size-16"
              style={{ backgroundColor: slot.hex }}
            >
              {initial}
            </span>
          </div>

          <div
            aria-label={`Slot ${slot.slotNumber} of 4`}
            className="flex items-center gap-2.5 rounded-lg border border-[#232842] bg-bg px-3.5 py-1.5"
          >
            {ORDERED_PLAYER_SLOTS.map((color) => {
              const isActive = color === playerColor;
              return (
                <span
                  key={color}
                  className="size-2.5 rounded-full border transition-colors"
                  style={
                    isActive
                      ? { backgroundColor: slot.hex, borderColor: slot.hex }
                      : { backgroundColor: "transparent", borderColor: "#2E3554" }
                  }
                />
              );
            })}
          </div>

          <span
            className="font-mono text-[11px] font-bold tracking-widest uppercase"
            style={{ color: slot.hex }}
          >
            {slot.slotLabel}
          </span>
        </div>

        {/* Right Room & Status Column */}
        <div className="flex min-w-0 flex-col items-start gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2.5 rounded-lg border border-[#232842] bg-recess px-3 py-1.5">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-muted uppercase">
                ROOM
              </span>
              <span className="font-mono text-sm font-bold tracking-widest text-ink">
                {formatRoomCodeSpaced(roomCode)}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-[#232842] bg-recess px-3 py-1.5">
              <span
                className={`size-2 rounded-full ${
                  motionReady ? "bg-[#14D9B5]" : "bg-[#F59E0B]"
                }`}
              />
              <span className="font-mono text-[11px] font-bold tracking-wider text-ink uppercase">
                {motionReady ? "MOTION READY" : "MOTION STANDBY"}
              </span>
            </div>
          </div>

          <h2 className="truncate font-sans text-3xl font-bold leading-none tracking-tight text-ink uppercase sm:text-4xl">
            {displayName}
          </h2>

          <p className="font-sans text-sm font-bold leading-snug tracking-wide text-ink uppercase sm:text-base">
            YOU&apos;RE IN —<br />
            WAITING FOR HOST
          </p>
        </div>
      </div>
    </ControllerShell>
  );
}
