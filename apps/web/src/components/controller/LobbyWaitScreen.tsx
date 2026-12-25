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

export type LobbyWaitScreenProps = {
  roomCode: string;
  playerName: string;
  playerColor: PlayerColor;
  playerSlot?: number;
  motionReady?: boolean;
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

export function LobbyWaitScreen({
  roomCode,
  playerName,
  playerColor,
  playerSlot,
  motionReady = true,
  onOpenSettings,
}: LobbyWaitScreenProps) {
  const colorHex = PLAYER_HEX[playerColor] ?? PLAYER_HEX.sky;
  const slot = playerSlot ?? PLAYER_SLOT[playerColor] ?? 1;
  const initial = (playerName.trim()[0] ?? "P").toUpperCase();
  const formattedCode = roomCode.trim().toUpperCase().split("").join(" ");

  return (
    <ControllerShell
      title="ROOM LINKED"
      showTagline={false}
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
      <div className="grid w-full grid-cols-[185px_1fr] items-center gap-4 sm:grid-cols-[230px_1fr] sm:gap-6">
        {/* Left Player Cartridge */}
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#232842] bg-[#121526] p-3 sm:p-4">
          <div className="flex size-20 items-center justify-center rounded-2xl border border-[#232842] bg-[#0D1117] sm:size-24">
            <span
              className="flex size-14 items-center justify-center rounded-full text-2xl font-bold text-[#0D1117] sm:size-16 sm:text-3xl"
              style={{
                backgroundColor: colorHex,
                fontFamily: '"Plus Jakarta Sans", sans-serif',
              }}
            >
              {initial}
            </span>
          </div>

          <div
            aria-label={`Player slot ${slot} of 4`}
            className="flex items-center gap-2.5 rounded-lg border border-[#232842] bg-[#0D1117] px-3 py-1.5"
          >
            {[1, 2, 3, 4].map((idx) => (
              <span
                key={idx}
                className="size-2.5 rounded-full border"
                style={
                  idx === slot
                    ? { backgroundColor: colorHex, borderColor: colorHex }
                    : { backgroundColor: "transparent", borderColor: "#2E3557" }
                }
              />
            ))}
          </div>

          <span
            className="text-[11px] font-bold tracking-widest uppercase"
            style={{
              color: colorHex,
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            }}
          >
            PLAYER 0{slot}
          </span>
        </div>

        {/* Right Status & Waiting Info */}
        <div className="flex min-w-0 flex-col items-start gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <div className="flex items-center gap-3 rounded-lg border border-[#232842] bg-[#121526] px-3 py-1.5">
              <span
                className="text-[11px] font-bold tracking-widest text-[#7D859E] uppercase"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                ROOM
              </span>
              <span
                className="text-sm font-bold tracking-widest text-white"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                {formattedCode}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-[#232842] bg-[#121526] px-3 py-1.5">
              <span
                className={`size-2 rounded-full ${
                  motionReady ? "bg-[#14D9B5]" : "bg-[#F59E0B]"
                }`}
              />
              <span
                className="text-[11px] font-bold tracking-wider text-white uppercase"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                {motionReady ? "MOTION READY" : "NOT CALIBRATED"}
              </span>
            </div>
          </div>

          <h2
            className="truncate text-2xl font-bold tracking-tight text-white uppercase sm:text-4xl"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {playerName}
          </h2>

          <p
            className="text-sm font-bold leading-snug tracking-wide text-white uppercase sm:text-lg"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            YOU&apos;RE IN —
            <br />
            WAITING FOR HOST
          </p>
        </div>
      </div>
    </ControllerShell>
  );
}
