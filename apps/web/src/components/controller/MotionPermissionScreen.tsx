import { ControllerShell } from "./ControllerShell";

export type MotionPermissionStatus =
  | "not-asked"
  | "granted"
  | "denied"
  | "unsupported"
  | "unavailable";

export type MotionPermissionScreenProps = {
  status: MotionPermissionStatus;
  onEnableMotion: () => void;
  onRetry: () => void;
  onContinue?: () => void;
};

const STATE_CONFIG: Record<
  MotionPermissionStatus,
  {
    badge: string;
    badgeTone: string;
    dotTone: string;
    heading: string;
    description: string;
    actionLabel?: string;
    actionKind?: "enable" | "retry" | "continue";
    hint?: string;
  }
> = {
  "not-asked": {
    badge: "PERMISSION NEEDED",
    badgeTone: "border-[#232842] text-white",
    dotTone: "bg-[#7D859E]",
    heading: "ENABLE MOTION",
    description:
      "Your phone's tilt and swings become game moves. Tap the trigger, then choose Allow.",
    actionLabel: "ENABLE MOTION CONTROLS",
    actionKind: "enable",
  },
  granted: {
    badge: "MOTION ACTIVE",
    badgeTone: "border-[#14D9B5]/40 text-[#14D9B5]",
    dotTone: "bg-[#14D9B5]",
    heading: "SENSORS READY",
    description:
      "Motion access is granted. Next, we will level your phone toward the TV.",
    actionLabel: "CONTINUE TO CALIBRATE",
    actionKind: "continue",
  },
  denied: {
    badge: "PERMISSION DENIED",
    badgeTone: "border-[#EF4444]/40 text-[#EF4444]",
    dotTone: "bg-[#EF4444]",
    heading: "MOTION ACCESS BLOCKED",
    description:
      "Allow Motion & Orientation access in your browser site settings, then tap Retry.",
    actionLabel: "RETRY PERMISSION",
    actionKind: "retry",
  },
  unavailable: {
    badge: "SENSORS UNAVAILABLE",
    badgeTone: "border-[#F59E0B]/40 text-[#F59E0B]",
    dotTone: "bg-[#F59E0B]",
    heading: "CAN'T REACH SENSORS",
    description:
      "Motion sensors are not responding right now. Check that HTTPS is active and try again.",
    actionLabel: "RETRY",
    actionKind: "retry",
  },
  unsupported: {
    badge: "NOT SUPPORTED",
    badgeTone: "border-[#F59E0B]/40 text-[#F59E0B]",
    dotTone: "bg-[#F59E0B]",
    heading: "DEVICE NOT SUPPORTED",
    description: "This browser does not support DeviceMotion sensors.",
    hint: "Open the join link in Safari (iOS) or Chrome (Android) on your phone instead.",
  },
};

export function MotionPermissionScreen({
  status,
  onEnableMotion,
  onRetry,
  onContinue,
}: MotionPermissionScreenProps) {
  const cfg = STATE_CONFIG[status];

  const handleAction = () => {
    if (cfg.actionKind === "enable") onEnableMotion();
    else if (cfg.actionKind === "retry") onRetry();
    else if (cfg.actionKind === "continue") (onContinue ?? onEnableMotion)();
  };

  return (
    <ControllerShell title="MOTION BAY" step="02">
      <div className="grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-[180px_1fr] sm:gap-6">
        {/* Left Sensor Emblem */}
        <div className="hidden h-full flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#232842] bg-[#121526] p-3 sm:flex">
          <div
            className={`grid size-20 place-items-center rounded-full border-2 ${
              status === "granted"
                ? "border-[#14D9B5] text-[#14D9B5]"
                : status === "denied"
                  ? "border-[#EF4444] text-[#EF4444]"
                  : status === "unavailable" || status === "unsupported"
                    ? "border-[#F59E0B] text-[#F59E0B]"
                    : "border-[#5B4BFF] text-[#5B4BFF]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <ellipse cx="12" cy="12" rx="4" ry="9" />
              <line x1="3" y1="12" x2="21" y2="12" />
            </svg>
          </div>
          <span
            className="text-[11px] font-bold tracking-widest text-[#7D859E] uppercase"
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
          >
            Motion Input
          </span>
        </div>

        {/* Right Copy & Action */}
        <div className="flex flex-col items-start gap-2.5">
          <span
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
            className={`inline-flex items-center gap-2 rounded-lg border bg-[#121526] px-3 py-1 text-[11px] font-bold tracking-wider ${cfg.badgeTone}`}
          >
            <span className={`size-2 rounded-full ${cfg.dotTone}`} />
            {cfg.badge}
          </span>

          <h2
            className="text-xl font-bold tracking-tight text-white uppercase sm:text-2xl"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {cfg.heading}
          </h2>

          <p className="max-w-md text-sm leading-snug text-[#7D859E]">
            {cfg.description}
          </p>

          {cfg.hint && (
            <p className="rounded-xl border border-[#232842] bg-[#121526] px-3 py-2 text-xs font-medium text-white">
              {cfg.hint}
            </p>
          )}

          {cfg.actionLabel && (
            <button
              type="button"
              onClick={handleAction}
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              className="mt-0.5 min-h-12 w-full max-w-sm rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-6 py-2.5 text-sm font-bold tracking-wider text-white uppercase shadow-lg transition-opacity hover:opacity-95"
            >
              {cfg.actionLabel}
            </button>
          )}
        </div>
      </div>
    </ControllerShell>
  );
}
