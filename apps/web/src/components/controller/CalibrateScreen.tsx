import ActionButton from "./ActionButton";
import StatusLayout from "./StatusLayout";

interface Props {
  state: "waiting" | "success";
  onCalibrate: () => void;
}

export default function CalibrateScreen({ state, onCalibrate }: Props) {
  const done = state === "success";
  return (
    <StatusLayout
      title="Calibration"
      icon={done ? "✓" : "◎"}
      tone={done ? "text-emerald-400" : "text-accent"}
      status={done ? "Calibrated" : "Not calibrated"}
      heading={done ? "Aim locked" : "Point at the TV"}
      message={done ? "Your centre is set. Get ready to play." : "Hold your phone level, point it at the middle of the TV, then calibrate."}
    >
      {!done && <ActionButton onClick={onCalibrate}>Calibrate</ActionButton>}
    </StatusLayout>
  );
}
