import { useState } from "react";
import { ControllerShell } from "./ControllerShell";

export type MotionPermissionStatus =
  | "not-asked"
  | "granted"
  | "denied"
  | "unsupported"
  | "unavailable";

export interface MotionPermissionScreenProps {
  status: MotionPermissionStatus;
  onEnableMotion: () => void;
  onRetry: () => void;
  onContinue?: () => void;
}

interface StateConfig {
  badge: string;
  badgeDotClass: string;
  heading: string;
  body: string;
  ringColor: string;
  helpNote?: string;
}

const STATE_CONFIG: Record<MotionPermissionStatus, StateConfig> = {
  "not-asked": {
    badge: "PERMISSION NEEDED",
    badgeDotClass: "bg-muted",
    heading: "ENABLE MOTION",
    body: "Your phone's tilt and swings become game moves. Tap the trigger, then choose Allow.",
    ringColor: "var(--color-accent)",
  },
  granted: {
    badge: "MOTION ENABLED",
    badgeDotClass: "bg-[#14d9b5]",
    heading: "MOTION IS ON",
    body: "Motion input is active. Calibrate to align your controller with the TV.",
    ringColor: "#14d9b5",
  },
  denied: {
    badge: "ACCESS DENIED",
    badgeDotClass: "bg-[#ef4444]",
    heading: "MOTION BLOCKED",
    body: "Allow motion access in your browser settings, then return here and retry.",
    ringColor: "#ef4444",
    helpNote: "On iOS Safari: Settings → Safari → Motion & Orientation Access, or reload the tab.",
  },
  unsupported: {
    badge: "UNSUPPORTED",
    badgeDotClass: "bg-[#f59e0b]",
    heading: "MOTION NOT SUPPORTED",
    body: "This device or browser does not support motion control. Open the room link on a mobile phone with Chrome or Safari instead.",
    ringColor: "#f59e0b",
    helpNote: "Desktop browsers and some in-app browsers lack gyroscope access. Scan the QR code on a phone.",
  },
  unavailable: {
    badge: "SENSOR UNAVAILABLE",
    badgeDotClass: "bg-muted",
    heading: "NO MOTION DATA",
    body: "Keep this page open and move your phone gently. If there's still no signal, reload and retry.",
    ringColor: "var(--color-accent)",
    helpNote: "Make sure you opened the page over HTTPS and your phone is not in power-saving sensor lock.",
  },
};

function MotionGlyph({ status, color }: { status: MotionPermissionStatus; color: string }) {
  return (
    <div
      className="flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border-4 bg-bg/90 shadow-inner"
      style={{ borderColor: color }}
      aria-hidden="true"
    >
      {status === "not-asked" && (
        <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
          <circle cx="24" cy="24" r="16" stroke={color} strokeWidth="3.5" />
          <ellipse cx="24" cy="24" rx="7" ry="16" stroke={color} strokeWidth="3" />
          <line x1="8" y1="24" x2="40" y2="24" stroke={color} strokeWidth="3" />
          <circle cx="24" cy="24" r="3" fill={color} />
        </svg>
      )}
      {status === "granted" && (
        <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
          <path
            d="M12 25L20.5 33.5L36 16"
            stroke={color}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {status === "denied" && (
        <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
          <circle cx="24" cy="24" r="15" stroke={color} strokeWidth="4" />
          <line x1="13.5" y1="13.5" x2="34.5" y2="34.5" stroke={color} strokeWidth="4" />
        </svg>
      )}
      {status === "unsupported" && (
        <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
          <circle cx="24" cy="24" r="16" stroke={color} strokeWidth="3.5" />
          <path
            d="M19 19C19 16.2 21.2 14.5 24 14.5C26.8 14.5 29 16.2 29 18.8C29 21.5 26 22.5 24.5 24.2C24.1 24.7 24 25.3 24 26.5"
            stroke={color}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="32.5" r="2.2" fill={color} />
        </svg>
      )}
      {status === "unavailable" && (
        <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
          <path
            d="M24 10L39 36H9L24 10Z"
            stroke={color}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <line x1="24" y1="20" x2="24" y2="27.5" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="32" r="2" fill={color} />
        </svg>
      )}
    </div>
  );
}

export function MotionPermissionScreen({
  status,
  onEnableMotion,
  onRetry,
  onContinue,
}: MotionPermissionScreenProps) {
  const [showHelp, setShowHelp] = useState(false);
  const cfg = STATE_CONFIG[status];

  return (
    <ControllerShell title="Motion Bay" stepLabel="PLAYER LINK / 02">
      <div className="grid h-full min-h-0 grid-cols-[170px_1fr] sm:grid-cols-[210px_1fr] items-center gap-4 sm:gap-6">
        {/* Left recessed badge panel */}
        <div className="flex h-full flex-col items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-surface/70 p-3">
          <MotionGlyph status={status} color={cfg.ringColor} />
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted">
            Motion Input
          </span>
        </div>

        {/* Right status + actions */}
        <div className="flex min-w-0 flex-col justify-center gap-2.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-bg/90 px-3 py-1">
            <span className={`h-2 w-2 rounded-full ${cfg.badgeDotClass}`} aria-hidden="true" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
              {cfg.badge}
            </span>
          </div>

          <h2 className="font-sans text-xl sm:text-2xl font-bold uppercase tracking-tight text-ink">
            {cfg.heading}
          </h2>

          <p className="max-w-md text-xs sm:text-sm leading-relaxed text-muted">
            {showHelp && cfg.helpNote ? cfg.helpNote : cfg.body}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            {status === "not-asked" && (
              <button
                type="button"
                onClick={onEnableMotion}
                className="min-h-[48px] min-w-[48px] flex-1 max-w-sm cursor-pointer rounded-xl bg-accent px-5 font-sans text-sm sm:text-base font-bold uppercase tracking-wider text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] transition hover:brightness-110 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Enable Motion Controls
              </button>
            )}

            {status === "granted" && (
              <button
                type="button"
                onClick={onContinue ?? onEnableMotion}
                className="min-h-[48px] min-w-[48px] flex-1 max-w-sm cursor-pointer rounded-xl bg-accent px-5 font-sans text-sm sm:text-base font-bold uppercase tracking-wider text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] transition hover:brightness-110 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Continue to Calibrate
              </button>
            )}

            {(status === "denied" || status === "unavailable") && (
              <>
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[48px] min-w-[140px] flex-1 cursor-pointer rounded-xl bg-accent px-5 font-sans text-sm sm:text-base font-bold uppercase tracking-wider text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] transition hover:brightness-110 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {status === "denied" ? "Try Again" : "Retry"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="min-h-[48px] min-w-[120px] flex-1 cursor-pointer rounded-xl border border-white/15 bg-pill px-4 font-sans text-sm font-bold uppercase tracking-wider text-ink transition hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {showHelp ? "Hide Tip" : status === "denied" ? "How to Fix" : "Get Help"}
                </button>
              </>
            )}

            {status === "unsupported" && (
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                className="min-h-[48px] min-w-[48px] flex-1 max-w-sm cursor-pointer rounded-xl bg-accent px-5 font-sans text-sm sm:text-base font-bold uppercase tracking-wider text-ink shadow-[0_6px_20px_rgba(124,140,255,0.4)] transition hover:brightness-110 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {showHelp ? "Back to Info" : "Get Help"}
              </button>
            )}
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
