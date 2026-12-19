import type { ControllerCallbacks, MotionPermissionState } from "./types";

interface MotionScreenProps extends ControllerCallbacks {
  state: MotionPermissionState;
}

const ICONS: Record<MotionPermissionState, string> = {
  "not-asked": "🕹️",
  granted: "✅",
  denied: "⛔",
  unsupported: "📵",
  unavailable: "📴",
};

export default function MotionScreen({ state, onEnableMotion, onRetryMotion }: MotionScreenProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="text-5xl">{ICONS[state]}</div>

      {state === "not-asked" && (
        <>
          <h1 className="text-2xl font-bold text-white">Motion needed</h1>
          <p className="max-w-sm text-sm text-[#7D859E]">
            wiiwooh plays with your phone's motion sensors. Enable motion access to swing and tilt.
          </p>
          <button
            type="button"
            onClick={onEnableMotion}
            className="mt-2 h-14 min-w-48 rounded-2xl bg-gradient-to-r from-[#6657FF] to-[#4B3BEB] px-8 text-base font-bold text-white shadow-[0_0_24px_rgba(91,75,255,0.5)] active:scale-[0.98]"
          >
            Enable motion
          </button>
        </>
      )}

      {state === "granted" && (
        <>
          <h1 className="text-2xl font-bold text-white">Motion enabled</h1>
          <p className="text-sm text-[#14D9B5]">Ready when you are — calibrate next.</p>
        </>
      )}

      {state === "denied" && (
        <>
          <h1 className="text-2xl font-bold text-[#EF4444]">Motion access denied</h1>
          <p className="max-w-sm text-sm text-[#7D859E]">
            Motion is off for this site. You can still play with on-screen buttons.
          </p>
          <button
            type="button"
            onClick={onRetryMotion}
            className="mt-2 flex h-14 min-w-48 items-center justify-center rounded-2xl border-2 border-[#EF4444]/60 px-8 text-base font-bold text-[#EF4444] transition hover:bg-[#EF4444]/10 active:scale-[0.98]"
          >
            Retry
          </button>
        </>
      )}

      {state === "unsupported" && (
        <>
          <h1 className="text-2xl font-bold text-white">Motion not supported</h1>
          <p className="max-w-sm text-sm text-[#7D859E]">
            This device doesn't expose motion sensors to the browser. Play with the on-screen
            buttons instead — they work everywhere.
          </p>
          <button
            type="button"
            className="mt-2 flex h-14 min-w-48 items-center justify-center rounded-2xl bg-[#1b2236] px-8 text-base font-bold text-white transition hover:bg-[#232842] active:scale-[0.98]"
          >
            Continue without motion
          </button>
        </>
      )}

      {state === "unavailable" && (
        <>
          <h1 className="text-2xl font-bold text-[#F59E0B]">Motion unavailable</h1>
          <p className="max-w-sm text-sm text-[#7D859E]">
            Sensors aren't responding right now. Check that motion access is enabled in your
            browser settings, then try again.
          </p>
          <button
            type="button"
            onClick={onRetryMotion}
            className="mt-2 flex h-14 min-w-48 items-center justify-center rounded-2xl border-2 border-[#F59E0B]/60 px-8 text-base font-bold text-[#F59E0B] transition hover:bg-[#F59E0B]/10 active:scale-[0.98]"
          >
            Retry
          </button>
        </>
      )}
    </div>
  );
}
