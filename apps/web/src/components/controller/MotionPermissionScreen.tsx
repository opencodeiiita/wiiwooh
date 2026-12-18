export type MotionPermissionState =
  | "not-asked"
  | "granted"
  | "denied"
  | "unavailable"
  | "unsupported";

type MotionPermissionProps = {
  state: MotionPermissionState;
  onEnableMotion: () => void;
  onRetry: () => void;
  onContinue: () => void;
  onHelp: () => void;
};

const screenContent = {
  "not-asked": {
    status: "PERMISSION NEEDED",
    title: "ENABLE MOTION",
    description: "Your phone's tilt and swings become game moves.",
    icon: "◎",
    color: "#7C8CFF",
    button: "ENABLE MOTION CONTROLS",
  },
  granted: {
    status: "MOTION ENABLED",
    title: "MOTION IS ON",
    description: "Motion input is active. Calibrate your controller.",
    icon: "✓",
    color: "#14D9B5",
    button: "CONTINUE TO CALIBRATE",
  },
  denied: {
    status: "ACCESS DENIED",
    title: "MOTION BLOCKED",
    description: "Allow motion access in your browser settings and retry.",
    icon: "⊘",
    color: "#EF4444",
    button: "TRY AGAIN",
  },
  unavailable: {
    status: "SENSOR UNAVAILABLE",
    title: "NO MOTION DATA",
    description: "Move your phone gently, then retry.",
    icon: "⚠",
    color: "#7C8CFF",
    button: "RETRY",
  },
  unsupported: {
    status: "UNSUPPORTED",
    title: "MOTION NOT SUPPORTED",
    description: "Open the room link on a supported phone.",
    icon: "?",
    color: "#FB923C",
    button: "GET HELP",
  },
};

export default function MotionPermissionScreen({
  state,
  onEnableMotion,
  onRetry,
  onContinue,
  onHelp,
}: MotionPermissionProps) {
  const content = screenContent[state];

  function handleAction() {
    switch (state) {
      case "not-asked":
        onEnableMotion();
        break;
      case "granted":
        onContinue();
        break;
      case "denied":
      case "unavailable":
        onRetry();
        break;
      case "unsupported":
        onHelp();
        break;
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center p-3">
      <div className="w-full max-w-3xl rounded-2xl border border-accent bg-surface p-4">

        <header className="flex items-center gap-6 mb-4">
          <span className="font-bold text-accent">wiiwooh</span>
          <h1 className="text-xl font-bold">MOTION BAY</h1>
        </header>

        <div className="grid grid-cols-[1fr_2fr] gap-4">

          <div className="flex flex-col items-center justify-center rounded-xl border border-muted bg-bg p-4">
            <div
              className="h-24 w-24 rounded-full border-2 flex items-center justify-center text-5xl"
              style={{ color: content.color }}
            >
              {content.icon}
            </div>

            <p className="text-muted mt-3 text-sm">
              MOTION INPUT
            </p>
          </div>

          <div className="flex flex-col gap-3">

            <p
              className="text-sm font-bold"
              style={{ color: content.color }}
            >
              {content.status}
            </p>

            <h2 className="text-2xl font-bold">
              {content.title}
            </h2>

            <p className="text-muted">
              {content.description}
            </p>

            <div className="flex gap-2">
  <button
    onClick={handleAction}
    className="flex-1 bg-accent rounded-lg min-h-12 font-bold p-2"
  >
    {content.button}
  </button>

  {(state === "denied" || state === "unavailable") && (
    <button
      onClick={onHelp}
      className="flex-1 border border-muted rounded-lg min-h-12 p-2"
    >
      GET HELP
    </button>
  )}
</div>

          </div>
        </div>
      </div>
    </div>
  );
}