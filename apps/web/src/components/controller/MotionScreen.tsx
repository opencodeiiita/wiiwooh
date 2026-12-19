import ActionButton from "./ActionButton";
import StatusLayout from "./StatusLayout";

export type MotionState = "not-asked" | "granted" | "denied" | "unsupported" | "unavailable";

const COPY: Record<MotionState, { icon: string; tone: string; status: string; heading: string; message: string }> = {
  "not-asked": {
    icon: "⟳",
    tone: "text-accent",
    status: "Permission needed",
    heading: "Enable motion",
    message: "Your phone's tilts and swings become game moves. Tap the button, then choose Allow.",
  },
  granted: {
    icon: "✓",
    tone: "text-emerald-400",
    status: "Access allowed",
    heading: "Motion ready",
    message: "Motion controls are on. Next, point your phone at the TV to calibrate.",
  },
  denied: {
    icon: "⊘",
    tone: "text-red-400",
    status: "Access denied",
    heading: "Motion blocked",
    message: "Allow motion access in your browser settings, then come back and try again.",
  },
  unsupported: {
    icon: "!",
    tone: "text-amber-400",
    status: "Not supported",
    heading: "No motion sensor",
    message: "This device or browser can't read motion. Scan the code on the TV with a phone, using Safari or Chrome.",
  },
  unavailable: {
    icon: "?",
    tone: "text-amber-400",
    status: "No sensor data",
    heading: "Motion unavailable",
    message: "No motion is coming through. Move your phone a little, close other apps using sensors, then try again.",
  },
};

interface Props {
  state: MotionState;
  onEnable: () => void;
  onRetry: () => void;
}

export default function MotionScreen({ state, onEnable, onRetry }: Props) {
  return (
    <StatusLayout title="Motion controls" {...COPY[state]}>
      {state === "not-asked" && <ActionButton onClick={onEnable}>Enable motion controls</ActionButton>}
      {(state === "denied" || state === "unavailable") && <ActionButton onClick={onRetry}>Try again</ActionButton>}
    </StatusLayout>
  );
}
