import { useState, type FormEvent } from "react";
import { PLAYER_COLORS, ROOM_CODE_LEN } from "@wiiwooh/shared";
import { ControllerShell } from "./ControllerShell";

export type PlayerColor = (typeof PLAYER_COLORS)[number];

export type JoinScreenProps = {
  initialRoomCode?: string;
  takenColors?: PlayerColor[];
  onJoin: (payload: { roomCode: string; name: string; color: PlayerColor }) => void;
};

type ColorMeta = {
  label: string;
  hex: string;
  shape: "circle" | "triangle" | "diamond" | "square";
};

const COLOR_META: Record<PlayerColor, ColorMeta> = {
  sky: { label: "P1", hex: "#38BDF8", shape: "circle" },
  orange: { label: "P2", hex: "#FB923C", shape: "triangle" },
  green: { label: "P3", hex: "#4ADE80", shape: "diamond" },
  pink: { label: "P4", hex: "#F472B6", shape: "square" },
};

const ORDERED_COLORS: PlayerColor[] = ["sky", "orange", "green", "pink"].filter(
  (c): c is PlayerColor => (PLAYER_COLORS as readonly string[]).includes(c),
);

function sanitizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-HJ-NP-Z]/g, "")
    .slice(0, ROOM_CODE_LEN);
}

function ShapeGlyph({ shape, hex }: { shape: ColorMeta["shape"]; hex: string }) {
  if (shape === "circle") {
    return <span className="block size-3.5 rounded-full" style={{ backgroundColor: hex }} />;
  }
  if (shape === "square") {
    return <span className="block size-3.5 rounded-[3px]" style={{ backgroundColor: hex }} />;
  }
  if (shape === "diamond") {
    return <span className="block size-3 rotate-45 rounded-[2px]" style={{ backgroundColor: hex }} />;
  }
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
      <polygon points="8,2 15,14 1,14" fill={hex} />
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
    const firstFree = ORDERED_COLORS.find((c) => !takenColors.includes(c));
    return firstFree ?? null;
  });

  const activeColor =
    selectedColor && !takenColors.includes(selectedColor) ? selectedColor : null;

  const trimmedName = name.trim();
  const isCodeValid = /^[A-HJ-NP-Z]{4}$/.test(roomCode);
  const isNameValid = trimmedName.length >= 1 && trimmedName.length <= 12;
  const canJoin = isCodeValid && isNameValid && activeColor !== null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canJoin || !activeColor) return;
    onJoin({ roomCode, name: trimmedName, color: activeColor });
  };

  return (
    <ControllerShell title="JOIN A ROOM" step="01">
      <form
        onSubmit={handleSubmit}
        className="grid w-full grid-cols-1 items-center gap-3 sm:grid-cols-2 sm:gap-5"
      >
        {/* Left column: Room Code + Player Name */}
        <div className="flex flex-col gap-2.5 sm:border-r sm:border-[#232842] sm:pr-5">
          <div>
            <label
              htmlFor="room-code-input"
              className="mb-1 block text-[11px] font-semibold tracking-widest text-[#7D859E] uppercase"
            >
              Room Code
            </label>
            <div className="relative">
              <input
                id="room-code-input"
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={ROOM_CODE_LEN}
                value={roomCode}
                onChange={(e) => setRoomCode(sanitizeRoomCode(e.target.value))}
                placeholder="W7KP"
                aria-label="Room Code"
                className="sr-only"
              />
              <label
                htmlFor="room-code-input"
                className="grid cursor-text grid-cols-4 gap-2"
                style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
              >
                {Array.from({ length: ROOM_CODE_LEN }).map((_, idx) => {
                  const char = roomCode[idx] ?? "";
                  const isFocused = idx === Math.min(roomCode.length, ROOM_CODE_LEN - 1);
                  return (
                    <span
                      key={idx}
                      className={`flex h-11 items-center justify-center rounded-xl border bg-[#121526] text-lg font-bold tracking-wider transition-colors ${
                        isFocused
                          ? "border-[#14D9B5] text-white"
                          : "border-[#232842] text-white"
                      }`}
                    >
                      {char || <span className="text-[#7D859E]/40">·</span>}
                    </span>
                  );
                })}
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="player-name-input"
              className="mb-1 block text-[11px] font-semibold tracking-widest text-[#7D859E] uppercase"
            >
              Player Name
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={12}
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 12))}
              placeholder="Enter your name"
              className="h-11 w-full rounded-xl border border-[#232842] bg-[#121526] px-3 text-sm font-semibold text-white placeholder:text-[#7D859E]/60 focus:border-[#5B4BFF] focus:outline-none"
            />
          </div>

          <p className="text-[11px] font-medium tracking-wider text-[#7D859E] uppercase">
            Enter the 4-letter code on the TV (no I or O)
          </p>
        </div>

        {/* Right column: Player Colour + Join Button */}
        <div className="flex flex-col justify-between gap-2.5">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-widest text-[#7D859E] uppercase">
              Choose Your Player
            </span>
            <div className="grid grid-cols-4 gap-2">
              {ORDERED_COLORS.map((color) => {
                const meta = COLOR_META[color];
                const isTaken = takenColors.includes(color);
                const isSelected = activeColor === color;

                return (
                  <button
                    key={color}
                    type="button"
                    disabled={isTaken}
                    aria-label={`${meta.label} ${color}${isTaken ? " (taken)" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => !isTaken && setSelectedColor(color)}
                    className={`flex min-h-12 min-w-12 flex-col items-center justify-center gap-1 rounded-xl border-2 px-1.5 py-1.5 transition-all ${
                      isTaken
                        ? "cursor-not-allowed border-[#232842] bg-[#121526]/60 opacity-35"
                        : isSelected
                          ? "border-white bg-[#1B2236] shadow-md"
                          : "border-[#232842] bg-[#121526] hover:border-[#7D859E]/60"
                    }`}
                  >
                    <ShapeGlyph shape={meta.shape} hex={meta.hex} />
                    <span
                      className="text-[11px] font-bold text-white"
                      style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                    >
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canJoin}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="min-h-12 w-full rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-5 py-2.5 text-sm font-bold tracking-wider text-white uppercase shadow-lg transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            Join Room
          </button>

          <p
            className="text-[11px] font-bold tracking-wider text-[#38BDF8] uppercase"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            {activeColor
              ? `${COLOR_META[activeColor].label} (${activeColor}) selected`
              : "Select an available player"}
          </p>
        </div>
      </form>
    </ControllerShell>
  );
}
