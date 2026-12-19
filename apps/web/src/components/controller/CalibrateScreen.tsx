import { ControllerShell } from "./ControllerShell";

export type CalibrateStatus = "waiting" | "success";

export type CalibrateScreenProps = {
  status: CalibrateStatus;
  onCalibrate: () => void;
  onContinue?: () => void;
};

export function CalibrateScreen({
  status,
  onCalibrate,
  onContinue,
}: CalibrateScreenProps) {
  const isSuccess = status === "success";

  return (
    <ControllerShell title="LEVEL CALIBRATION" step="03">
      <div className="grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-2 sm:gap-5">
        {/* Left Level Viewfinder */}
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#232842] bg-[#121526] p-3.5">
          <span
            className="self-start text-[11px] font-bold tracking-widest text-[#7D859E] uppercase"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            Level Viewfinder
          </span>

          <div className="relative flex h-16 w-full max-w-[250px] items-center justify-center rounded-full border border-[#232842] bg-[#0D1117] px-6">
            {/* Horizontal track + ticks */}
            <div className="relative flex w-full items-center justify-between">
              <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[#232842]" />
              {Array.from({ length: 7 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`relative z-10 w-0.5 ${
                    idx === 3 ? "h-6 bg-white" : "h-3 bg-[#7D859E]/50"
                  }`}
                />
              ))}
            </div>

            {/* Bubble */}
            <span
              className={`absolute size-8 rounded-full transition-transform duration-300 ${
                isSuccess
                  ? "translate-x-0 bg-[#14D9B5] shadow-[0_0_20px_rgba(20,217,181,0.55)]"
                  : "-translate-x-6 bg-[#14D9B5]/90 shadow-[0_0_14px_rgba(20,217,181,0.35)]"
              }`}
            />
          </div>

          <span
            className="text-xs font-bold tracking-widest text-[#14D9B5] uppercase"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            {isSuccess ? "Level Locked" : "Center the Bubble"}
          </span>
        </div>

        {/* Right Status & Action */}
        <div className="flex flex-col items-start gap-2.5">
          <span
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
            className={`inline-flex items-center gap-2 rounded-lg border bg-[#121526] px-3 py-1 text-[11px] font-bold tracking-wider ${
              isSuccess
                ? "border-[#14D9B5]/40 text-[#14D9B5]"
                : "border-[#232842] text-white"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                isSuccess ? "bg-[#14D9B5]" : "bg-[#F59E0B]"
              }`}
            />
            {isSuccess ? "CALIBRATED" : "NOT CALIBRATED"}
          </span>

          <h2
            className="text-xl font-bold leading-tight tracking-tight text-white uppercase sm:text-2xl"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {isSuccess ? "CONTROLLER READY" : "HOLD PHONE LEVEL AT TV"}
          </h2>

          <p className="text-sm text-[#7D859E]">
            {isSuccess
              ? "Your neutral aim point is locked in. You're ready for the lobby."
              : "Center the bubble, then tap Calibrate."}
          </p>

          <button
            type="button"
            onClick={isSuccess ? (onContinue ?? onCalibrate) : onCalibrate}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="mt-0.5 min-h-12 w-full rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-6 py-2.5 text-sm font-bold tracking-wider text-white uppercase shadow-lg transition-opacity hover:opacity-95"
          >
            {isSuccess ? "Continue" : "Calibrate"}
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
