import { PLAYER_COLORS, ROOM_CODE_LEN } from "@wiiwooh/shared";
import { useState, type FormEvent } from "react";
import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import ControllerShell from "./ControllerShell";

export interface JoinPayload {
  roomCode: string;
  name: string;
  color: PlayerColor;
}

export interface JoinScreenProps {
  initialRoomCode?: string;
  takenColors?: readonly PlayerColor[];
  onJoin: (payload: JoinPayload) => void;
}

const VALID_CODE_CHAR = /^[A-HJ-NP-Z]$/;

export function sanitizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .split("")
    .filter((ch) => VALID_CODE_CHAR.test(ch))
    .slice(0, ROOM_CODE_LEN)
    .join("");
}

export function isValidJoinInput(
  roomCode: string,
  name: string,
  color: PlayerColor | null,
  takenColors: readonly PlayerColor[],
): color is PlayerColor {
  const trimmedName = name.trim();
  return (
    roomCode.length === ROOM_CODE_LEN &&
    trimmedName.length >= 1 &&
    trimmedName.length <= 12 &&
    color !== null &&
    !takenColors.includes(color)
  );
}

const COLOR_LABELS: Record<PlayerColor, { slot: string; name: string }> = {
  orange: { slot: "P1", name: "Orange" },
  sky: { slot: "P2", name: "Sky" },
  green: { slot: "P3", name: "Green" },
  pink: { slot: "P4", name: "Pink" },
};

function PlayerShape({ color }: { color: PlayerColor }) {
  if (color === "orange") {
    return <span className="size-3.5 rounded-full bg-current" aria-hidden="true" />;
  }
  if (color === "sky") {
    return (
      <svg className="size-3.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <polygon points="8,2 15,14 1,14" />
      </svg>
    );
  }
  if (color === "green") {
    return <span className="size-3 rotate-45 bg-current" aria-hidden="true" />;
  }
  return <span className="size-3.5 rounded-[2px] bg-current" aria-hidden="true" />;
}

export default function JoinScreen({
  initialRoomCode = "",
  takenColors = [],
  onJoin,
}: JoinScreenProps) {
  const [roomCode, setRoomCode] = useState(() => sanitizeRoomCode(initialRoomCode));
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState<PlayerColor | null>(() => {
    const firstFree = PLAYER_COLORS.find((c) => !takenColors.includes(c));
    return firstFree ?? null;
  });

  const activeColor =
    selectedColor && !takenColors.includes(selectedColor) ? selectedColor : null;
  const canJoin = isValidJoinInput(roomCode, name, activeColor, takenColors);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canJoin || !activeColor) return;
    onJoin({ roomCode, name: name.trim(), color: activeColor });
  }

  return (
    <ControllerShell stepTitle="JOIN A ROOM" stepLabel="PLAYER LINK / 01" tagline="Swing. Tilt. Play.">
      <form
        onSubmit={handleSubmit}
        className="grid w-full grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_1px_1.05fr] sm:gap-5"
      >
        {/* Left: Room Code + Player Name */}
        <div className="flex flex-col gap-2.5">
          <div>
            <label
              htmlFor="wiiwooh-room-code"
              className="mb-1 block font-mono text-[11px] font-bold tracking-wider text-muted uppercase"
            >
              Room Code
            </label>
            <input
              id="wiiwooh-room-code"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={ROOM_CODE_LEN}
              value={roomCode}
              onChange={(e) => setRoomCode(sanitizeRoomCode(e.target.value))}
              placeholder="WJKP"
              aria-describedby="room-code-hint"
              className="min-h-[48px] w-full rounded-xl border border-[#2a3152] bg-bg px-3.5 font-mono text-xl font-bold tracking-[0.38em] text-white uppercase outline-none transition-colors placeholder:text-muted/40 focus:border-[#14d9b5]"
            />
            <p id="room-code-hint" className="mt-1 font-mono text-[10px] tracking-wide text-muted uppercase">
              4 letters (no I or O) - enter the code on the TV
            </p>
          </div>

          <div>
            <label
              htmlFor="wiiwooh-player-name"
              className="mb-1 flex items-center justify-between font-mono text-[11px] font-bold tracking-wider text-muted uppercase"
            >
              <span>Player Name</span>
              <span>{name.trim().length}/12</span>
            </label>
            <input
              id="wiiwooh-player-name"
              type="text"
              maxLength={12}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Maya"
              className="min-h-[48px] w-full rounded-xl border border-[#2a3152] bg-bg px-3.5 text-base font-semibold text-white outline-none transition-colors placeholder:text-muted/40 focus:border-[#7c8cff]"
            />
          </div>
        </div>

        <div aria-hidden="true" className="hidden h-44 w-px bg-[#232842] sm:block" />

        {/* Right: Colour picker + Join button */}
        <div className="flex flex-col gap-3">
          <div>
            <span className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-muted uppercase">
              Choose Your Player
            </span>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Player colour">
              {PLAYER_COLORS.map((color) => {
                const isTaken = takenColors.includes(color);
                const isSelected = activeColor === color;
                const hex = PLAYER_HEX[color];
                const meta = COLOR_LABELS[color];
                return (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${meta.slot} ${meta.name}${isTaken ? " (taken)" : ""}`}
                    disabled={isTaken}
                    onClick={() => setSelectedColor(color)}
                    style={{
                      borderColor: isSelected ? hex : isTaken ? "#232842" : `${hex}66`,
                      backgroundColor: isSelected ? hex : "#0e111b",
                      color: isSelected ? "#0e111b" : hex,
                    }}
                    className={[
                      "flex min-h-[52px] min-w-[48px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-1.5 font-mono text-[11px] font-bold transition-transform",
                      isTaken
                        ? "cursor-not-allowed opacity-35 line-through"
                        : "cursor-pointer active:scale-95",
                    ].join(" ")}
                  >
                    <PlayerShape color={color} />
                    <span>{meta.slot}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canJoin}
            className={[
              "min-h-[48px] w-full rounded-xl px-4 font-sans text-sm font-bold tracking-wider uppercase transition-all",
              canJoin
                ? "cursor-pointer bg-[#5b4bff] text-white shadow-[0_6px_20px_rgba(91,75,255,0.4)] hover:bg-[#6657ff] active:translate-y-0.5"
                : "cursor-not-allowed border border-[#232842] bg-recess text-muted/60",
            ].join(" ")}
          >
            Join Room
          </button>

          <p className="font-mono text-[11px] font-bold tracking-wider uppercase" style={{ color: activeColor ? PLAYER_HEX[activeColor] : "#8a94a8" }}>
            {activeColor
              ? `${COLOR_LABELS[activeColor].slot} (${COLOR_LABELS[activeColor].name}) selected`
              : "All colours taken"}
          </p>
        </div>
      </form>
    </ControllerShell>
  );
}
