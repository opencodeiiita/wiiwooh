import { useId } from "react";

export function WiiwoohLogoMark({ className = "size-6" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `ic_bg_${uid}`;
  const arcId = `ic_arc_${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#6657FF" />
          <stop offset="100%" stopColor="#4B3BEB" />
        </linearGradient>
        <linearGradient id={arcId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#14D9B5" stopOpacity="0.30" />
          <stop offset="50%" stopColor="#14D9B5" stopOpacity="1" />
          <stop offset="100%" stopColor="#52F2D4" stopOpacity="1" />
        </linearGradient>
      </defs>
      <g transform="translate(256, 256) scale(1.0) translate(-256, -256)">
        <circle cx="256" cy="256" r="240" fill={`url(#${bgId})`} />
        <path
          d="M 102.37 283.09 A 156 156 0 0 1 234.29 101.52"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.26"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <g transform="rotate(22 256 256)">
          <rect x="193" y="142" width="126" height="228" rx="32" fill="#FFFFFF" />
          <rect x="208" y="159" width="96" height="194" rx="20" fill="#121526" />
          <circle
            cx="256"
            cy="256"
            r="30"
            fill="none"
            stroke="#14D9B5"
            strokeOpacity="0.34"
            strokeWidth="5"
          />
          <circle cx="256" cy="256" r="16" fill="#14D9B5" />
        </g>
        <path
          d="M 164.31 382.21 A 156 156 0 0 0 405.96 213.0"
          fill="none"
          stroke={`url(#${arcId})`}
          strokeWidth="20"
          strokeLinecap="round"
        />
        <circle cx="385.33" cy="168.77" r="11" fill="#52F2D4" />
      </g>
    </svg>
  );
}
