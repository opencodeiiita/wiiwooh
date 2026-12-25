import { ControllerShell } from "./ControllerShell";

type PlayScreenProps = {
  playerName: string;
  playerSlot: 1 | 2 | 3 | 4;
  onFire: () => void;
  onRecenter: () => void;
  onSettings: () => void;
};

const playerColors = {
  1: "#38BDF8",
  2: "#FB923C",
  3: "#4ADE80",
  4: "#F472B6",
};

export function PlayScreen({
  playerName,
  playerSlot,
  onFire,
  onRecenter,
  onSettings,
}: PlayScreenProps) {
  const playerColor = playerColors[playerSlot];

  return (
    <ControllerShell
      title={`P${playerSlot} / ${playerName}`}
      step="05"
      showTagline={false}
      rightSlot={
        <button
          type="button"
          aria-label="Controller settings"
          onClick={onSettings}
          className="size-12 cursor-pointer rounded-xl border border-[#232842] bg-[#121526] text-2xl text-white hover:border-[#14D9B5]"
        >
          ⚙
        </button>
      }
    >
      <div className="grid h-full min-h-0 w-full grid-cols-[1fr_0.3fr_1.2fr] gap-3">
        <div className="flex min-w-0 items-center justify-center rounded-2xl border border-[#232842] bg-[#121526] p-3">
          <button
            type="button"
            onClick={onRecenter}
            className="h-16 w-full max-w-[140px] cursor-pointer touch-manipulation rounded-full border-2 border-[#14D9B5] font-bold text-[#14D9B5] transition-colors hover:bg-[#14D9B5]/10 active:bg-[#14D9B5]/20 focus-visible:outline-2 focus-visible:outline-white"
          >
            RECENTER
          </button>
        </div>

        <div
          aria-hidden="true"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#232842] bg-[#121526] px-3"
        >
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index} className="h-0.5 w-full rounded-full bg-[#232842]" />
          ))}
        </div>

        <div className="flex min-w-0 items-center justify-center rounded-2xl border border-[#232842] bg-[#121526] p-3">
          <button
            type="button"
            onClick={onFire}
            style={{ backgroundColor: playerColor }}
            className="aspect-square w-full max-w-[200px] cursor-pointer touch-manipulation rounded-full border-4 border-[#14D9B5] text-3xl font-bold text-[#0D1117] shadow-[0_0_0_6px_#232842] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            FIRE
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
