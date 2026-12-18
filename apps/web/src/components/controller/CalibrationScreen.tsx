type CalibrationProps = {
  calibrated: boolean;
  onCalibrate: () => void;
  onContinue: () => void;
};

export default function CalibrationScreen({
  calibrated,
  onCalibrate,
  onContinue,
}: CalibrationProps) {
  return (
    <div className="flex flex-1 items-center justify-center p-3">
      <div className="w-full max-w-3xl bg-surface border border-accent rounded-2xl p-4">

        <header className="flex items-center gap-6 mb-4">
          <span className="text-accent font-bold">wiiwooh</span>
          <h1 className="text-xl font-bold">LEVEL CALIBRATION</h1>
        </header>

        <div className="grid grid-cols-2 gap-4">

          <div className="bg-bg border border-muted rounded-xl p-4 flex flex-col justify-center gap-5">

            <p className="text-muted text-sm">
              LEVEL VIEWFINDER
            </p>

            <div className="relative rounded-full h-16 border-2 border-muted flex items-center">

              <div className="absolute left-3 right-3 h-0.5 bg-muted" />

              <div className="absolute left-1/2 h-10 w-0.5 bg-white" />

              <div
                className="absolute w-10 h-10 rounded-full
                           bg-[#14D9B5] -translate-x-1/2
                           flex items-center justify-center
                           text-black font-bold transition-all"
                style={{
                  left: calibrated ? "50%" : "35%",
                }}
              >
                {calibrated ? "✓" : ""}
              </div>

            </div>

            <p className="text-[#14D9B5] text-center text-sm">
              {calibrated ? "AXIS LOCKED" : "CENTER THE BUBBLE"}
            </p>

          </div>

          <div className="flex flex-col gap-4">

            <p className="text-sm font-bold text-[#14D9B5]">
              {calibrated ? "CALIBRATED" : "NOT CALIBRATED"}
            </p>

            <h2 className="text-2xl font-bold">
              {calibrated
                ? "LEVEL LOCKED"
                : "HOLD PHONE LEVEL AT TV"}
            </h2>

            <p className="text-muted">
              {calibrated
                ? "Your neutral aim is set."
                : "Center the bubble, then calibrate."}
            </p>

            <button
              onClick={calibrated ? onContinue : onCalibrate}
              className="bg-accent rounded-lg min-h-12 font-bold p-2"
            >
              {calibrated ? "CONTINUE" : "CALIBRATE"}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}