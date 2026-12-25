import { ControllerShell } from "./ControllerShell";

export type ControllerConnectionStatus = "disconnected" | "reconnecting" | "kicked";

export type StatusScreenProps = {
  status: ControllerConnectionStatus;
  roomCode: string;
  retryAttempt?: number;
  maxRetries?: number;
  onReconnect?: () => void;
  onJoinAnotherRoom?: () => void;
};

function StatusEmblem({ status }: { status: ControllerConnectionStatus }) {
  if (status === "reconnecting") {
    return (
      <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#5B4BFF] bg-[#0D1117] text-[#5B4BFF] sm:size-28">
        <svg viewBox="0 0 24 24" className="size-11" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 9 15 9" />
        </svg>
      </div>
    );
  }

  if (status === "kicked") {
    return (
      <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#EF4444] bg-[#0D1117] text-[#EF4444] sm:size-28">
        <svg viewBox="0 0 24 24" className="size-11" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <line x1="6.3" y1="6.3" x2="17.7" y2="17.7" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex size-24 items-center justify-center rounded-full border-2 border-[#EF4444] bg-[#0D1117] text-[#EF4444] sm:size-28">
      <svg viewBox="0 0 24 24" className="size-11" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M5 12.55a10 10 0 0 1 5.17-2.39" />
        <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
        <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
        <circle cx="12" cy="20" r="1" fill="currentColor" />
      </svg>
    </div>
  );
}

export function StatusScreen({
  status,
  roomCode,
  retryAttempt = 2,
  maxRetries = 5,
  onReconnect,
  onJoinAnotherRoom,
}: StatusScreenProps) {
  const code = roomCode.trim().toUpperCase() || "----";
  const retryLabel = `RETRY ${String(retryAttempt).padStart(2, "0")} / ${String(maxRetries).padStart(2, "0")}`;

  const config =
    status === "reconnecting"
      ? {
          pill: retryLabel,
          dotColor: "bg-[#7D859E]",
          heading: "RECONNECTING...",
          message: `Keep this screen open while your controller reconnects to ${code}.`,
        }
      : status === "kicked"
        ? {
            pill: "REMOVED BY HOST",
            dotColor: "bg-[#EF4444]",
            heading: "YOU WERE REMOVED",
            message: `The host removed you from ${code}. Use a different room code to play again.`,
          }
        : {
            pill: "ROOM LINK OFF",
            dotColor: "bg-[#EF4444]",
            heading: "CONNECTION LOST",
            message: `Room ${code} stopped responding. Check your Wi-Fi before reconnecting.`,
          };

  return (
    <ControllerShell
      title="CONNECTION STATUS"
      showTagline={false}
      headerRight={
        <span
          className="text-[11px] font-bold tracking-widest text-white uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          ROOM {code}
        </span>
      }
    >
      <div className="grid w-full grid-cols-[175px_1fr] items-center gap-4 sm:grid-cols-[215px_1fr] sm:gap-6">
        {/* Left Emblem Bay */}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#232842] bg-[#121526] p-3.5 sm:p-4">
          <StatusEmblem status={status} />
          <div aria-hidden="true" className="grid grid-cols-5 gap-1.5 opacity-25">
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className="size-1 rounded-full bg-[#7D859E]" />
            ))}
          </div>
        </div>

        {/* Right Message & Actions */}
        <div className="flex min-w-0 flex-col items-start gap-2.5 sm:gap-3">
          <span
            style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#232842] bg-[#121526] px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase"
          >
            <span className={`size-2 rounded-full ${config.dotColor}`} />
            {config.pill}
          </span>

          <h2
            className="text-xl font-bold leading-tight tracking-tight text-white uppercase sm:text-3xl"
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
          >
            {config.heading}
          </h2>

          <p className="text-xs leading-relaxed text-[#7D859E] sm:text-sm">
            {config.message}
          </p>

          {status === "disconnected" ? (
            <div className="mt-1 grid w-full grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onReconnect}
                style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                className="min-h-12 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-4 py-2 text-xs font-bold tracking-wider text-white uppercase shadow-lg transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm"
              >
                RECONNECT
              </button>
              <button
                type="button"
                onClick={onJoinAnotherRoom}
                style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                className="min-h-12 rounded-xl border border-[#232842] bg-[#121526] px-4 py-2 text-xs font-bold tracking-wider text-white uppercase transition hover:border-[#3A4169] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5] sm:text-sm"
              >
                JOIN ANOTHER ROOM
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onJoinAnotherRoom}
              style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
              className="mt-1 min-h-12 w-full rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase shadow-lg transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm"
            >
              JOIN ANOTHER ROOM
            </button>
          )}
        </div>
      </div>
    </ControllerShell>
  );
}
