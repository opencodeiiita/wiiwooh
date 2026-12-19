import { useMemo, useState } from "react";
import type { ControllerCallbacks } from "./types";

export const PLAYER_COLORS = [
  { name: "P1", shape: "Circle", hex: "#38BDF8" },
  { name: "P2", shape: "Triangle", hex: "#FB923C" },
  { name: "P3", shape: "Diamond", hex: "#4ADE80" },
  { name: "P4", shape: "Square", hex: "#F472B6" },
] as const;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

function sanitizeCode(raw: string) {
  return raw
    .toUpperCase()
    .split("")
    .filter((c) => CODE_ALPHABET.includes(c))
    .slice(0, 4)
    .join("");
}

interface JoinScreenProps extends ControllerCallbacks {
  initialRoomCode?: string;
  takenColors?: number[];
}

export default function JoinScreen({
  initialRoomCode = "",
  takenColors = [],
  onJoin,
}: JoinScreenProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(() => sanitizeCode(initialRoomCode));
  const [colorIndex, setColorIndex] = useState<number | null>(null);

  const nameValid = name.trim().length >= 1 && name.trim().length <= 12;
  const codeValid = code.length === 4;
  const canJoin = nameValid && codeValid && colorIndex !== null;

  const swatches = useMemo(() => PLAYER_COLORS, []);

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6">
      <div className="text-center">
        <div className="font-pixel text-sm tracking-widest text-[#14D9B5]">wiiwooh</div>
        <h1 className="mt-2 text-2xl font-bold text-white">Join the room</h1>
        <p className="mt-1 text-sm text-[#7D859E]">Swing. Tilt. Play.</p>
      </div>

      <div className="flex w-full max-w-md flex-col gap-4">
        {/* Name */}
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#7D859E]">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 12))}
            placeholder="1–12 characters"
            className="h-12 rounded-xl border border-[#232842] bg-[#0e111b] px-4 text-base font-semibold text-white outline-none placeholder:text-[#7D859E]/50 focus:border-[#5B4BFF]"
          />
        </label>

        {/* Room code */}
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#7D859E]">Room code</span>
          <input
            value={code}
            onChange={(e) => setCode(sanitizeCode(e.target.value))}
            placeholder="4 letters"
            autoCapitalize="characters"
            className="h-12 rounded-xl border border-[#232842] bg-[#0e111b] px-4 font-mono text-xl font-bold tracking-[0.3em] text-white outline-none placeholder:tracking-normal placeholder:text-[#7D859E]/50 focus:border-[#5B4BFF]"
          />
        </label>

        {/* Colour */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#7D859E]">Your colour</span>
          <div className="flex gap-3">
            {swatches.map((c, i) => {
              const taken = takenColors.includes(i);
              const selected = colorIndex === i;
              return (
                <button
                  key={c.name}
                  type="button"
                  disabled={taken}
                  aria-label={`${c.name} ${c.shape}`}
                  onClick={() => setColorIndex(i)}
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl border-2 transition ${
                    taken
                      ? "cursor-not-allowed border-[#232842] opacity-30"
                      : selected
                        ? "border-white shadow-[0_0_0_3px_rgba(255,255,255,0.25)]"
                        : "border-transparent hover:border-[#7D859E]"
                  }`}
                  style={{ backgroundColor: taken ? "#1a2036" : c.hex }}
                >
                  <span className="text-[10px] font-bold text-black/70">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Join button — disabled until everything is valid */}
        <button
          type="button"
          disabled={!canJoin}
          onClick={() => colorIndex !== null && onJoin?.(name.trim(), code, colorIndex)}
          className={`mt-1 h-14 rounded-2xl text-base font-bold transition ${
            canJoin
              ? "bg-gradient-to-r from-[#6657FF] to-[#4B3BEB] text-white shadow-[0_0_24px_rgba(91,75,255,0.5)] active:scale-[0.98]"
              : "cursor-not-allowed bg-[#1b2236] text-[#7D859E]"
          }`}
        >
          Join game
        </button>
      </div>
    </div>
  );
}
