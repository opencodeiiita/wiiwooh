import { WiiwoohLogoMark } from "./WiiwoohBrand";

export type RotateOverlayProps = {
  forceShow?: boolean;
};

export function RotateOverlay({ forceShow = false }: RotateOverlayProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{ fontFamily: '"Inter", system-ui, sans-serif' }}
      className={`fixed inset-0 z-50 flex-col items-center justify-center bg-[#0D1117] p-6 text-center ${
        forceShow ? "flex" : "hidden portrait:flex"
      }`}
    >
      <div className="mb-6 flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-2">
          <WiiwoohLogoMark className="size-7 shrink-0" />
          <span
            className="text-base font-bold tracking-tight text-white"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            wiiwooh
          </span>
        </div>
        <span className="text-xs font-medium text-[#7D859E]">
          Swing<span className="text-[#14D9B5]">.</span> Tilt
          <span className="text-[#14D9B5]">.</span> Play
          <span className="text-[#14D9B5]">.</span>
        </span>
      </div>

      <div className="flex w-full max-w-[300px] flex-col items-center gap-4 rounded-3xl border border-[#232842] bg-[#121526] p-6 shadow-2xl">
        {/* Portrait -> Landscape Illustration */}
        <svg viewBox="0 0 120 90" className="h-24 w-32" fill="none" aria-hidden="true">
          <rect
            x="10"
            y="14"
            width="28"
            height="48"
            rx="6"
            stroke="#232842"
            strokeWidth="3"
            fill="#0D1117"
          />
          <path
            d="M46 18 C64 12, 78 20, 82 34"
            stroke="#14D9B5"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M75 30 L82 36 L87 28"
            stroke="#14D9B5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="52"
            y="42"
            width="58"
            height="34"
            rx="7"
            stroke="#FFFFFF"
            strokeWidth="3"
            fill="#121526"
          />
          <circle cx="98" cy="59" r="5" fill="#14D9B5" />
          <rect x="60" y="57" width="8" height="4" rx="2" fill="#FFFFFF" />
        </svg>

        <h2
          className="text-2xl font-bold leading-tight tracking-tight text-white uppercase"
          style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
        >
          Rotate Your Phone
        </h2>
        <p className="text-sm text-[#7D859E]">Hold sideways like a controller</p>
      </div>
    </div>
  );
}
