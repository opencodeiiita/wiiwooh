export interface RotateOverlayProps {
  /** Force visibility in dev previews regardless of viewport orientation. */
  forceVisible?: boolean;
}

export default function RotateOverlay({ forceVisible = false }: RotateOverlayProps) {
  const visibilityClass = forceVisible ? "flex" : "hidden portrait:flex";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${visibilityClass} fixed inset-0 z-50 flex-col items-center justify-center bg-bg/95 px-6 py-8 text-center backdrop-blur-sm`}
    >
      <div className="mb-6 flex items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-full bg-[#5b4bff] text-xs font-bold text-white"
        >
          w
        </span>
        <span className="font-sans text-base font-bold tracking-tight text-white">wiiwooh</span>
      </div>

      <div className="flex w-full max-w-[300px] flex-col items-center rounded-3xl border border-[#232842] bg-[#121526] px-6 py-9 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        {/* Portrait to landscape graphic */}
        <svg
          width="148"
          height="112"
          viewBox="0 0 148 112"
          fill="none"
          aria-hidden="true"
          className="mb-6"
        >
          <rect
            x="10"
            y="8"
            width="38"
            height="64"
            rx="8"
            stroke="#2a3152"
            strokeWidth="3"
            fill="#0e111b"
          />
          <rect x="17" y="18" width="24" height="40" rx="3" fill="#1b2236" />
          <path
            d="M58 18 C82 14, 98 22, 106 38"
            stroke="#14d9b5"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M97 34 L107 40 L112 29"
            stroke="#14d9b5"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="64"
            y="50"
            width="74"
            height="42"
            rx="9"
            stroke="#f2f4f8"
            strokeWidth="3.5"
            fill="#0e111b"
          />
          <circle cx="122" cy="71" r="6" fill="#14d9b5" />
          <rect x="74" y="68" width="12" height="5" rx="2.5" fill="#f2f4f8" />
        </svg>

        <h2 className="font-sans text-2xl font-bold tracking-tight text-white uppercase leading-tight">
          Rotate Your Phone
        </h2>
        <p className="mt-2.5 text-sm font-medium text-muted">
          Hold sideways like a controller
        </p>
      </div>
    </div>
  );
}
