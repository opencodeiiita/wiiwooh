import { WiiwoohLogoMark, WiiwoohTagline } from "./ControllerShell";

export interface RotateOverlayProps {
  /** Force the overlay visible regardless of viewport orientation (used in dev preview). */
  forceVisible?: boolean;
}

export function RotateOverlay({ forceVisible = false }: RotateOverlayProps) {
  const visibilityClass = forceVisible ? "flex" : "hidden portrait:flex";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate your phone to landscape"
      className={`${visibilityClass} fixed inset-0 z-50 h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-bg px-6 py-8 text-ink select-none`}
    >
      <div className="flex flex-col items-center gap-1">
        <div className="flex items-center gap-2">
          <WiiwoohLogoMark size="md" />
          <span className="font-sans text-lg font-bold tracking-tight text-ink">wiiwooh</span>
        </div>
        <WiiwoohTagline />
      </div>

      <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-white/10 bg-surface px-6 py-8 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        <svg
          viewBox="0 0 180 120"
          className="mb-5 h-28 w-44"
          fill="none"
          aria-hidden="true"
        >
          {/* Portrait phone ghost */}
          <rect
            x="16"
            y="18"
            width="42"
            height="72"
            rx="9"
            stroke="var(--color-wash)"
            strokeWidth="3.5"
            fill="var(--color-recess)"
          />
          <rect x="24" y="29" width="26" height="44" rx="3" fill="var(--color-pill)" />

          {/* Curved rotation arrow */}
          <path
            d="M68 24C92 22 108 32 116 48"
            stroke="var(--color-accent)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M104 45L117 50L121 37"
            stroke="var(--color-accent)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Landscape controller phone */}
          <rect
            x="76"
            y="58"
            width="86"
            height="46"
            rx="10"
            stroke="var(--color-ink)"
            strokeWidth="3.5"
            fill="var(--color-bg)"
          />
          <rect x="86" y="79" width="16" height="5" rx="2.5" fill="var(--color-ink)" />
          <rect x="108" y="68" width="24" height="26" rx="4" fill="var(--color-pill)" />
          <circle cx="147" cy="81" r="8" fill="var(--color-accent)" />

          {/* Subtle motion arc beneath */}
          <path
            d="M62 102C84 114 128 116 156 104"
            stroke="var(--color-accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        <h2 className="font-sans text-2xl font-bold uppercase leading-tight tracking-tight text-ink">
          Rotate Your
          <br />
          Phone
        </h2>
        <p className="mt-2.5 text-sm text-muted">Hold sideways like a controller</p>
      </div>

      <div className="grid grid-cols-6 gap-1.5 opacity-30" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className="h-1 w-1 rounded-full bg-muted" />
        ))}
      </div>
    </div>
  );
}
