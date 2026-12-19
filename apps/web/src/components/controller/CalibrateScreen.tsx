import ControllerShell from "./ControllerShell";

export type CalibrationState = "waiting" | "success";

export interface CalibrateScreenProps {
  status: CalibrationState;
  onCalibrate: () => void;
  onContinue?: () => void;
}

export default function CalibrateScreen({
  status,
  onCalibrate,
  onContinue,
}: CalibrateScreenProps) {
  const isSuccess = status === "success";

  return (
    <ControllerShell stepTitle="LEVEL CALIBRATION" stepLabel="PLAYER LINK / 03">
      <div className="grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-[1.05fr_1fr] sm:gap-6">
        {/* Left: Level viewfinder */}
        <div className="flex flex-col items-center justify-between rounded-xl border border-[#232842] bg-recess px-4 py-3.5">
          <span className="self-start font-mono text-[10px] font-bold tracking-widest text-muted uppercase">
            Level Viewfinder
          </span>

          <div className="relative my-3 flex h-16 w-full max-w-[260px] items-center justify-center rounded-full border-2 border-[#2a3152] bg-bg px-4">
            <div aria-hidden="true" className="h-px w-full bg-[#3b456b]" />
            {/* Center reticle */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-2 bottom-2 w-0.5 -translate-x-1/2 bg-white/80"
            />
            {/* Bubble indicator */}
            <div
              className={[
                "absolute grid size-10 place-items-center rounded-full transition-all",
                isSuccess
                  ? "left-1/2 -translate-x-1/2 bg-[#14d9b5] text-[#0d1117] shadow-[0_0_20px_rgba(20,217,181,0.55)]"
                  : "left-[38%] -translate-x-1/2 bg-[#14d9b5]/85 text-[#0d1117]",
              ].join(" ")}
            >
              {isSuccess && (
                <span className="text-base font-bold" aria-hidden="true">
                  ✓
                </span>
              )}
            </div>
          </div>

          <span className="font-mono text-[11px] font-bold tracking-wider text-[#14d9b5] uppercase">
            {isSuccess ? "Axis Locked" : "Center the bubble"}
          </span>
        </div>

        {/* Right: Status + Action */}
        <div className="flex flex-col items-start gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#232842] bg-recess px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-white uppercase">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ backgroundColor: isSuccess ? "#14d9b5" : "#8a94a8" }}
            />
            {isSuccess ? "CALIBRATED" : "NOT CALIBRATED"}
          </span>

          <h2 className="font-sans text-xl font-bold tracking-tight text-white uppercase sm:text-2xl">
            {isSuccess ? "Level Locked" : "Hold Phone Level At TV"}
          </h2>

          <p className="text-sm leading-snug text-muted">
            {isSuccess
              ? "Your neutral aim is set. Ready to enter the lobby."
              : "Point the top edge toward the TV and tap Calibrate."}
          </p>

          <div className="mt-1 flex flex-wrap gap-2.5">
            {!isSuccess ? (
              <button
                type="button"
                onClick={onCalibrate}
                className="min-h-[48px] min-w-[180px] cursor-pointer rounded-xl bg-[#5b4bff] px-6 font-sans text-sm font-bold tracking-wider text-white uppercase shadow-[0_6px_20px_rgba(91,75,255,0.4)] hover:bg-[#6657ff] active:translate-y-0.5"
              >
                Calibrate
              </button>
            ) : (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[48px] min-w-[180px] cursor-pointer rounded-xl bg-[#14d9b5] px-6 font-sans text-sm font-bold tracking-wider text-[#0d1117] uppercase hover:bg-[#52f2d4] active:translate-y-0.5"
              >
                Continue
              </button>
            )}
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
