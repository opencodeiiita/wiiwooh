import { useRef, useState } from "react";
import { PLAYER_COLORS, ROOM_CODE_LEN } from "@wiiwooh/shared";
import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import { ControllerShell } from "./ControllerShell";

export interface JoinPayload {
  roomCode: string;
  name: string;
  color: PlayerColor;
}

export interface JoinScreenProps {
  initialRoomCode?: string;
  takenColors?: PlayerColor[];
  onJoin: (payload: JoinPayload) => void;
}

const VALID_CODE_CHAR = /[A-HJ-NP-Z]/g;
const MAX_NAME_LEN = 12;

export function sanitizeRoomCode(raw: string): string {
  const matches = raw.toUpperCase().match(VALID_CODE_CHAR);
  return matches ? matches.join("").slice(0, ROOM_CODE_LEN) : "";
}

const COLOR_ORDER: PlayerColor[] = ["sky", "orange", "green", "pink"].filter((c): c is PlayerColor =>
  (PLAYER_COLORS as readonly string[]).includes(c),
);

const COLOR_META: Record<PlayerColor, { slot: string; label: string }> = {
  sky: { slot: "P1", label: "Sky" },
  orange: { slot: "P2", label: "Orange" },
  green: { slot: "P3", label: "Green" },
  pink: { slot: "P4", label: "Pink" },
};

function PlayerShape({ color, selected }: { color: PlayerColor; selected: boolean }) {
  const fill = selected ? "var(--color-bg)" : PLAYER_HEX[color];
  if (color === "sky") {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
        <circle cx="10" cy="10" r="7" fill={fill} />
      </svg>
    );
  }
  if (color === "orange") {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
        <polygon points="10,2.5 17.5,16.5 2.5,16.5" fill={fill} />
      </svg>
    );
  }
  if (color === "green") {
    return (
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
        <polygon points="10,2 18,10 10,18 2,10" fill={fill} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="2" fill={fill} />
    </svg>
  );
}

export function JoinScreen({
  initialRoomCode = "",
  takenColors = [],
  onJoin,
}: JoinScreenProps) {
  const [roomCode, setRoomCode] = useState(() => sanitizeRoomCode(initialRoomCode));
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState<PlayerColor | null>(() => {
    const firstAvailable = COLOR_ORDER.find((c) => !takenColors.includes(c));
    return firstAvailable ?? null;
  });
  const [codeFocused, setCodeFocused] = useState(false);
  const codeInputRef = useRef<HTMLInputElement>(null);

  const takenSet = new Set(takenColors);
  const activeColor = selectedColor && !takenSet.has(selectedColor) ? selectedColor : null;
  const trimmedName = name.trim();
  const isCodeValid = roomCode.length === ROOM_CODE_LEN;
  const isNameValid = trimmedName.length >= 1 && trimmedName.length <= MAX_NAME_LEN;
  const canJoin = isCodeValid && isNameValid && activeColor !== null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canJoin || !activeColor) return;
    onJoin({ roomCode, name: trimmedName, color: activeColor });
  };

  const activeIndex = Math.min(roomCode.length, ROOM_CODE_LEN - 1);

  return (
    <ControllerShell title="Join a Room" stepLabel="PLAYER LINK / 01" tagline>
      <form
        onSubmit={handleSubmit}
        className="grid h-full min-h-0 grid-cols-1 sm:grid-cols-[1fr_1px_1fr] items-center gap-3 sm:gap-5"
      >
        {/* Left column: Room Code + Player Name */}
        <div className="flex flex-col justify-between gap-2.5">
          <div>
            <label
              htmlFor="controller-room-code"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-muted"
            >
              Room Code
            </label>
            <div className="relative">
              <input
                ref={codeInputRef}
                id="controller-room-code"
                type="text"
                inputMode="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={ROOM_CODE_LEN}
                value={roomCode}
                onFocus={() => setCodeFocused(true)}
                onBlur={() => setCodeFocused(false)}
                onChange={(e) => setRoomCode(sanitizeRoomCode(e.target.value))}
                aria-label="Room Code (4 letters, no I or O)"
                className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
              />
              <div
                onClick={() => codeInputRef.current?.focus()}
                className="grid grid-cols-4 gap-2"
              >
                {Array.from({ length: ROOM_CODE_LEN }).map((_, i) => {
                  const char = roomCode[i] ?? "";
                  const isActive = codeFocused && i === activeIndex;
                  return (
                    <div
                      key={i}
                      className={`flex min-h-[52px] items-center justify-center rounded-xl border-2 bg-bg font-mono text-2xl font-bold tracking-wider transition-colors ${
                        isActive
                          ? "border-accent text-ink shadow-[0_0_12px_rgba(124,140,255,0.35)]"
                          : char
                            ? "border-white/25 text-ink"
                            : "border-white/10 text-muted/40"
                      }`}
                    >
                      {char || "•"}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="controller-player-name"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Player Name
              </label>
              <span className="font-mono text-[10px] text-muted">
                {name.length}/{MAX_NAME_LEN}
              </span>
            </div>
            <input
              id="controller-player-name"
              type="text"
              maxLength={MAX_NAME_LEN}
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_NAME_LEN))}
              placeholder="Enter name"
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-bg px-3.5 font-sans text-base font-semibold text-ink placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>

          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
            Enter the 4-letter code on the TV (no I or O)
          </p>
        </div>

        {/* Vertical divider */}
        <div className="hidden sm:block h-[82%] w-px bg-white/10" aria-hidden="true" />

        {/* Right column: Colour Picker + Join CTA */}
        <div className="flex flex-col justify-between gap-3">
          <div>
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              Choose Your Player
            </span>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Player colour">
              {COLOR_ORDER.map((color) => {
                const isTaken = takenSet.has(color);
                const isSelected = activeColor === color;
                const hex = PLAYER_HEX[color];
                const meta = COLOR_META[color];
                return (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${meta.label} (${meta.slot})${isTaken ? " — taken" : ""}`}
                    disabled={isTaken}
                    onClick={() => !isTaken && setSelectedColor(color)}
                    style={{
                      borderColor: isTaken ? "rgba(255,255,255,0.1)" : hex,
                      backgroundColor: isSelected ? hex : undefined,
                      boxShadow: isSelected ? `0 0 14px ${hex}55` : undefined,
                    }}
                    className={`relative flex min-h-[54px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isTaken
                        ? "cursor-not-allowed bg-bg/40 opacity-35 grayscale"
                        : isSelected
                          ? "scale-[1.03] text-bg"
                          : "cursor-pointer bg-bg/90 text-ink hover:bg-pill"
                    }`}
                  >
                    <PlayerShape color={color} selected={isSelected} />
                    <span
                      className={`font-mono text-[11px] font-bold leading-none ${
                        isSelected ? "text-bg" : "text-ink"
                      }`}
                    >
                      {meta.slot}
                    </span>
                    {isTaken && (
                      <span
                        className="pointer-events-none absolute inset-x-1.5 top-1/2 h-0.5 -rotate-12 rounded-full bg-white/60"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="submit"
              disabled={!canJoin}
              className={`min-h-[52px] min-w-[48px] w-full rounded-xl px-4 font-sans text-base font-bold uppercase tracking-wider transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                canJoin
                  ? "cursor-pointer bg-accent text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] hover:brightness-110 active:translate-y-0.5"
                  : "cursor-not-allowed bg-pill text-muted/60"
              }`}
            >
              Join Room
            </button>

            <p
              className="font-mono text-[11px] font-bold uppercase tracking-wider"
              style={{ color: activeColor ? PLAYER_HEX[activeColor] : "var(--color-muted)" }}
            >
              {activeColor
                ? `PLAYER ${COLOR_META[activeColor].slot.replace("P", "0")} SELECTED (${COLOR_META[activeColor].label})`
                : "SELECT AN AVAILABLE COLOUR"}
            </p>
          </div>
        </div>
      </form>
    </ControllerShell>
  );
}
