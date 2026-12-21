import { ControllerShell } from "./ControllerShell";
import { formatRetryBadge } from "./controllerMeta";

export type ConnectionStatus = "disconnected" | "reconnecting" | "kicked";

export type ConnectionStatusScreenProps = {
  status: ConnectionStatus;
  roomCode: string;
  retryCount?: number;
  maxRetries?: number;
  onReconnect?: () => void;
  onJoinAnotherRoom?: () => void;
};

function StatusEmblem({ status }: { status: ConnectionStatus }) {
  if (status === "reconnecting") {
    return (
      <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#6657FF] bg-bg shadow-[0_0_24px_rgba(91,75,255,0.28)] sm:size-28">
        <svg
          viewBox="0 0 24 24"
          className="size-10 animate-spin text-[#6657FF]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 9 15 9" />
        </svg>
      </div>
    );
  }

  if (status === "kicked") {
    return (
      <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#EF4444] bg-bg shadow-[0_0_24px_rgba(239,68,68,0.22)] sm:size-28">
        <svg
          viewBox="0 0 24 24"
          className="size-10 text-[#EF4444]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#EF4444] bg-bg shadow-[0_0_24px_rgba(239,68,68,0.22)] sm:size-28">
      <svg
        viewBox="0 0 24 24"
        className="size-10 text-[#EF4444]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
        <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
        <path d="M5 12.86a10 10 0 0 1 5.17-2.89" />
        <path d="M8.5 16.43a5 5 0 0 1 7 0" />
        <line x1="12" y1="20" x2="12.01" y2="20" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    </div>
  );
}

export function ConnectionStatusScreen({
  status,
  roomCode,
  retryCount = 2,
  maxRetries = 5,
  onReconnect,
  onJoinAnotherRoom,
}: ConnectionStatusScreenProps) {
  const code = roomCode.trim().toUpperCase() || "W7KP";

  const copy =
    status === "reconnecting"
      ? {
          badge: formatRetryBadge(retryCount, maxRetries),
          dotColor: "#7D859E",
          title: "RECONNECTING...",
          description: `Keep this screen open while your controller reconnects to ${code}.`,
        }
      : status === "kicked"
        ? {
            badge: "REMOVED BY HOST",
            dotColor: "#EF4444",
            title: "YOU WERE REMOVED",
            description: `The host removed you from ${code}. Use a different room code to play again.`,
          }
        : {
            badge: "ROOM LINK OFF",
            dotColor: "#EF4444",
            title: "CONNECTION LOST",
            description: `Room ${code} stopped responding. Check your Wi-Fi before reconnecting.`,
          };

  return (
    <ControllerShell
      title="CONNECTION STATUS"
      showTagline={false}
      rightSlot={
        <span className="font-mono text-[11px] font-bold tracking-widest text-ink uppercase">
          ROOM {code}
        </span>
      }
    >
      <div className="grid w-full grid-cols-[152px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[184px_minmax(0,1fr)] sm:gap-6">
        {/* Left Emblem Card */}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#232842] bg-recess p-4">
          <StatusEmblem status={status} />
          <div aria-hidden="true" className="grid grid-cols-5 gap-1.5 opacity-55">
            {Array.from({ length: 10 }).map((_, idx) => (
              <span key={idx} className="size-1 rounded-full border border-[#2E3554]" />
            ))}
          </div>
        </div>

        {/* Right Status + Action Buttons */}
        <div className="flex min-w-0 flex-col items-start gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#232842] bg-recess px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-ink uppercase">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: copy.dotColor }}
            />
            {copy.badge}
          </span>

          <h2 className="font-sans text-2xl font-bold leading-tight tracking-tight text-ink uppercase sm:text-3xl">
            {copy.title}
          </h2>

          <p className="text-xs leading-relaxed text-muted sm:text-sm">
            {copy.description}
          </p>

          <div className="mt-1 flex w-full flex-wrap items-center gap-2.5 sm:flex-nowrap">
            {status === "disconnected" && (
              <button
                type="button"
                onClick={onReconnect}
                className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-4 font-sans text-xs font-bold tracking-wider text-white uppercase shadow-lg transition-opacity hover:opacity-95 active:scale-[0.98] sm:text-sm"
              >
                RECONNECT
              </button>
            )}

            <button
              type="button"
              onClick={onJoinAnotherRoom}
              className={`flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl px-4 font-sans text-xs font-bold tracking-wider uppercase transition-all active:scale-[0.98] sm:text-sm ${
                status === "disconnected"
                  ? "border border-[#232842] bg-recess text-ink hover:border-[#7C8CFF]"
                  : "bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] text-white shadow-lg hover:opacity-95"
              }`}
            >
              JOIN ANOTHER ROOM
            </button>
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
