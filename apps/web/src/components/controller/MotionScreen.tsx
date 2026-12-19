import { Frame } from "./Frame";

const states = {
  "not-asked": {
    label: "Permission needed",
    title: "Enable motion",
    message: "Your phone’s tilt and swings become game moves. Tap below, then choose Allow.",
    icon: (
      <>
        <circle cx="24" cy="24" r="18" />
        <ellipse cx="24" cy="24" rx="8" ry="18" />
        <path d="M6 24h36" />
      </>
    ),
    tone: "var(--primary)",
    action: "Enable motion controls",
  },
  granted: {
    label: "Motion enabled",
    title: "Motion is on",
    message: "Motion input is active. Calibrate to align your controller with the TV.",
    icon: <path d="m7 24 11 11 23-23" />,
    tone: "var(--mint)",
    action: "Continue to calibrate",
  },
  denied: {
    label: "Access denied",
    title: "Motion blocked",
    message: "Allow motion access in your browser settings, then return here and retry.",
    icon: (
      <>
        <circle cx="24" cy="24" r="18" />
        <path d="m11 11 26 26" />
      </>
    ),
    tone: "var(--danger)",
    action: "Try again",
    help: "How to fix",
  },
  unsupported: {
    label: "Unsupported",
    title: "Motion not supported",
    message:
      "This device or browser doesn’t support motion control. Open the room link on a supported phone.",
    icon: (
      <>
        <circle cx="24" cy="24" r="18" />
        <path d="M18 19a6 6 0 1 1 9 5q-3 1-3 4m0 6v.1" />
      </>
    ),
    tone: "var(--warning)",
    action: "Get help",
  },
  unavailable: {
    label: "Sensor unavailable",
    title: "No motion data",
    message:
      "Keep this page open and move your phone gently. If there’s still no signal, reload and retry.",
    icon: <path d="M24 5 44 40H4Z M24 18v9m0 6v.1" />,
    tone: "var(--primary)",
    action: "Retry",
    help: "Get help",
  },
};
export type MotionState = keyof typeof states;
interface MotionProps {
  state: MotionState;
  onEnableMotion: () => void;
  onRetry: () => void;
  onContinue: () => void;
  onHelp: () => void;
}

export function MotionScreen({ state, onEnableMotion, onRetry, onContinue, onHelp }: MotionProps) {
  const info = states[state];
  const actions = {
    "not-asked": onEnableMotion,
    denied: onRetry,
    unavailable: onRetry,
    granted: onContinue,
    unsupported: onHelp,
  };
  return (
    <Frame title="MOTION BAY" step="02">
      <section className="deck flex">
        <div className="instrument w-[29%]" aria-hidden>
          <span className="dial" style={{ color: info.tone }}>
            <svg
              width="62%"
              viewBox="0 0 48 48"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              {info.icon}
            </svg>
          </span>
          MOTION INPUT
        </div>
        <div className="readout">
          <span className="indicator">
            <span style={{ color: info.tone }}>●</span> {info.label}
          </span>
          <h2>{info.title}</h2>
          <p>{info.message}</p>
          <div className="flex gap-3">
            <button className="action flex-1" onClick={actions[state]}>
              {info.action}
            </button>
            {"help" in info && (
              <button className="action secondary flex-1" onClick={onHelp}>
                {info.help}
              </button>
            )}
          </div>
        </div>
      </section>
    </Frame>
  );
}
