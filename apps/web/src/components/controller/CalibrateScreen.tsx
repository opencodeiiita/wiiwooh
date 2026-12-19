import { Frame } from "./Frame";

interface CalibrateProps {
  state: "waiting" | "success";
  onCalibrate: () => void;
  onContinue: () => void;
}

export function CalibrateScreen({ state, onCalibrate, onContinue }: CalibrateProps) {
  const locked = state === "success";
  return (
    <Frame title="LEVEL CALIBRATION" step="03">
      <section className="deck flex">
        <div className="instrument w-[46%]" aria-hidden>
          <span className="self-start">LEVEL VIEWFINDER</span>
          <div className="level">
            <span style={{ left: locked ? "50%" : "39%" }}>{locked ? "✓" : ""}</span>
          </div>
          <span className="text-[var(--mint)]">{locked ? "AXIS LOCKED" : "CENTER THE BUBBLE"}</span>
        </div>
        <div className="readout">
          <span className="indicator">
            <span className={locked ? "text-[var(--mint)]" : "text-muted"}>●</span>{" "}
            {locked ? "Calibrated" : "Not calibrated"}
          </span>
          <h2>{locked ? "Level locked" : "Hold phone level at TV"}</h2>
          <p>{locked ? "Your neutral aim is set." : "Center the bubble, then calibrate."}</p>
          <button className="action" onClick={locked ? onContinue : onCalibrate}>
            {locked ? "Continue" : "Calibrate"}
          </button>
        </div>
      </section>
    </Frame>
  );
}
