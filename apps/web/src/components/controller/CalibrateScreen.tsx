import { ControllerShell } from "./ControllerShell";

export type CalibrateStatus = "waiting" | "success";

export interface CalibrateScreenProps {
  status: CalibrateStatus;
  onCalibrate: () => void;
  onContinue?: () => void;
}

export function CalibrateScreen({
  status,
  onCalibrate,
  onContinue,
}: CalibrateScreenProps) {
  const isSuccess = status === "success";

  return (
    <ControllerShell title="Level Calibration" stepLabel="PLAYER LINK / 03">
      <div className="grid h-full min-h-0 grid-cols-[1fr_1fr] items-center gap-4 sm:gap-6">
        {/* Left: Level Viewfinder */}
        <div className="flex h-full flex-col justify-between rounded-xl border border-white/10 bg-surface/70 p-3.5 sm:p-4">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
            Level Viewfinder
          </span>

          <div className="flex items-center justify-center py-2">
            <div className="relative flex h-20 w-full max-w-[260px] items-center justify-center rounded-full border-2 border-white/15 bg-bg px-4">
              {/* Scale line + ticks */}
              <div className="relative flex w-full items-center justify-between">
                <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-muted/40" />
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={i}
                    className={`relative z-0 w-0.5 rounded-full ${
                      i === 3 ? "h-7 bg-ink" : "h-3.5 bg-muted/50"
                    }`}
                  />
                ))}
              </div>

              {/* Bubble */}
              <div
                className={`absolute flex h-11 w-11 items-center justify-center rounded-full bg-[#14d9b5] shadow-[0_0_16px_rgba(20,217,181,0.55)] transition-transform duration-300 ${
                  isSuccess ? "translate-x-0 ring-2 ring-ink" : "-translate-x-7"
                }`}
                aria-hidden="true"
              >
                {isSuccess && (
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                    <path
                      d="M6 12.5L10.2 16.7L18 8.5"
                      stroke="var(--color-bg)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            </div>
          </div>

          <span className="text-center font-mono text-[11px] font-bold uppercase tracking-widest text-[#14d9b5]">
            {isSuccess ? "Axis Locked" : "Center the Bubble"}
          </span>
        </div>

        {/* Right: Instruction + CTA */}
        <div className="flex min-w-0 flex-col justify-center gap-2.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-bg/90 px-3 py-1">
            <span
              className={`h-2 w-2 rounded-full ${isSuccess ? "bg-[#14d9b5]" : "bg-muted"}`}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              {isSuccess ? "CALIBRATED" : "NOT CALIBRATED"}
            </span>
          </div>

          <h2 className="font-sans text-xl sm:text-2xl font-bold uppercase leading-tight tracking-tight text-ink">
            {isSuccess ? "LEVEL LOCKED" : "HOLD PHONE LEVEL AT TV"}
          </h2>

          <p className="text-xs sm:text-sm leading-relaxed text-muted">
            {isSuccess ? "Your neutral aim is set." : "Center the bubble, then calibrate."}
          </p>

          <button
            type="button"
            onClick={isSuccess ? (onContinue ?? onCalibrate) : onCalibrate}
            className="mt-1 min-h-[50px] min-w-[48px] w-full max-w-sm cursor-pointer rounded-xl bg-accent px-5 font-sans text-sm sm:text-base font-bold uppercase tracking-wider text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] transition hover:brightness-110 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isSuccess ? "Continue" : "Calibrate"}
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
