import ControllerShell from "./ControllerShell";

export type MotionPermissionState =
  | "not-asked"
  | "granted"
  | "denied"
  | "unsupported"
  | "unavailable";

export interface MotionPermissionScreenProps {
  status: MotionPermissionState;
  onEnableMotion: () => void;
  onRetry: () => void;
  onContinue?: () => void;
}

interface StateConfig {
  badge: string;
  dotColor: string;
  heading: string;
  description: string;
  hint?: string;
}

const STATE_CONFIG: Record<MotionPermissionState, StateConfig> = {
  "not-asked": {
    badge: "PERMISSION NEEDED",
    dotColor: "#8a94a8",
    heading: "ENABLE MOTION",
    description:
      "Your phone's tilt and swings become game moves. Tap the button below, then choose Allow.",
  },
  granted: {
    badge: "MOTION ACTIVE",
    dotColor: "#14d9b5",
    heading: "SENSORS READY",
    description: "Motion permission granted. Head to calibration to lock your neutral aim.",
  },
  denied: {
    badge: "ACCESS DENIED",
    dotColor: "#ef4444",
    heading: "MOTION BLOCKED",
    description:
      "Allow motion & orientation access in your browser settings, then return here and tap Retry.",
  },
  unsupported: {
    badge: "UNSUPPORTED",
    dotColor: "#f59e0b",
    heading: "SENSORS NOT SUPPORTED",
    description:
      "This browser or device does not expose motion sensors.",
    hint: "Open the join link on a mobile phone (iOS Safari or Android Chrome) over HTTPS to play.",
  },
  unavailable: {
    badge: "UNAVAILABLE",
    dotColor: "#f59e0b",
    heading: "SENSOR STREAM UNAVAILABLE",
    description:
      "Motion sensors could not be reached right now (HTTPS or device motion settings may be off).",
  },
};

export default function MotionPermissionScreen({
  status,
  onEnableMotion,
  onRetry,
  onContinue,
}: MotionPermissionScreenProps) {
  const cfg = STATE_CONFIG[status];
  const ringColor =
    status === "granted"
      ? "#14d9b5"
      : status === "denied"
        ? "#ef4444"
        : status === "not-asked"
          ? "#5b4bff"
          : "#f59e0b";

  return (
    <ControllerShell stepTitle="MOTION BAY" stepLabel="PLAYER LINK / 02">
      <div className="grid w-full grid-cols-1 items-center gap-3 sm:grid-cols-[180px_1fr] sm:gap-6">
        {/* Left sensor indicator bay */}
        <div className="hidden flex-col items-center justify-center rounded-xl border border-[#232842] bg-recess px-4 py-4 sm:flex">
          <div
            className="grid size-24 place-items-center rounded-full border-4 bg-bg"
            style={{ borderColor: ringColor, boxShadow: `0 0 24px ${ringColor}33` }}
          >
            <span className="font-mono text-xs font-bold uppercase" style={{ color: ringColor }}>
              {status === "granted" ? "OK" : status === "denied" ? "OFF" : status === "not-asked" ? "GYRO" : "!"}
            </span>
          </div>
          <span className="mt-3 font-mono text-[10px] font-bold tracking-widest text-muted uppercase">
            Motion Input
          </span>
        </div>

        {/* Right status & actions */}
        <div className="flex flex-col items-start gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#232842] bg-recess px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-white uppercase">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ backgroundColor: cfg.dotColor }}
            />
            {cfg.badge}
          </span>

          <h2 className="font-sans text-xl font-bold tracking-tight text-white sm:text-2xl">
            {cfg.heading}
          </h2>

          <p className="max-w-lg text-sm leading-snug text-muted">{cfg.description}</p>

          {cfg.hint && (
            <p className="rounded-lg border border-[#f59e0b]/30 bg-[#f59e0b]/10 px-3 py-1.5 text-xs font-medium text-[#fcd34d]">
              {cfg.hint}
            </p>
          )}

          <div className="mt-1 flex flex-wrap gap-2.5">
            {status === "not-asked" && (
              <button
                type="button"
                onClick={onEnableMotion}
                className="min-h-[48px] min-w-[200px] cursor-pointer rounded-xl bg-[#5b4bff] px-5 font-sans text-sm font-bold tracking-wider text-white uppercase shadow-[0_6px_20px_rgba(91,75,255,0.4)] hover:bg-[#6657ff] active:translate-y-0.5"
              >
                Enable Motion Controls
              </button>
            )}

            {status === "granted" && onContinue && (
              <button
                type="button"
                onClick={onContinue}
                className="min-h-[48px] min-w-[180px] cursor-pointer rounded-xl bg-[#14d9b5] px-5 font-sans text-sm font-bold tracking-wider text-[#0d1117] uppercase hover:bg-[#52f2d4] active:translate-y-0.5"
              >
                Continue to Calibrate
              </button>
            )}

            {(status === "denied" || status === "unavailable") && (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[48px] min-w-[160px] cursor-pointer rounded-xl bg-[#5b4bff] px-5 font-sans text-sm font-bold tracking-wider text-white uppercase hover:bg-[#6657ff] active:translate-y-0.5"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
