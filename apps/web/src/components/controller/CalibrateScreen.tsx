import type { CalibrateState, ControllerCallbacks } from "./types";

interface CalibrateScreenProps extends ControllerCallbacks {
  state: CalibrateState;
}

export default function CalibrateScreen({ state, onCalibrate, onRecenter }: CalibrateScreenProps) {
  if (state === "success") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#14D9B5]/15 text-4xl">
          🎯
        </div>
        <h1 className="text-2xl font-bold text-white">Calibrated!</h1>
        <p className="text-sm text-[#7D859E]">Center locked. Recentering is always one tap away.</p>
        <button
          type="button"
          onClick={onRecenter}
          className="mt-2 flex h-14 min-w-48 items-center justify-center rounded-2xl border-2 border-[#14D9B5]/60 px-8 text-base font-bold text-[#14D9B5] transition hover:bg-[#14D9B5]/10 active:scale-[0.98]"
        >
          Recenter
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-[#F59E0B]/20" />
        <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#F59E0B] bg-[#F59E0B]/10 text-3xl">
          📳
        </div>
      </div>
      <h1 className="text-2xl font-bold text-white">Hold still…</h1>
      <p className="max-w-sm text-sm text-[#7D859E]">
        Keep your phone flat and steady while we find neutral. Takes about 3 seconds.
      </p>
      <div className="mt-1 h-2 w-48 overflow-hidden rounded-full bg-[#1b2236]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#F59E0B]" />
      </div>
      <button
        type="button"
        onClick={onCalibrate}
        className="mt-2 flex h-14 min-w-48 items-center justify-center rounded-2xl bg-gradient-to-r from-[#6657FF] to-[#4B3BEB] px-8 text-base font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.5)] active:scale-[0.98]"
      >
        Calibrate
      </button>
    </div>
  );
}
