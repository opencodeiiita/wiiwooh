import { ControllerShell } from "./ControllerShell";

type ConnectionStatusScreenProps = {
  status: "disconnected" | "reconnecting" | "kicked";
  roomCode: string;
  onReconnect: () => void;
  onJoinAnotherRoom: () => void;
};

export function ConnectionStatusScreen({
  status,
  roomCode,
  onReconnect,
  onJoinAnotherRoom,
}: ConnectionStatusScreenProps) {
  const isDisconnected = status === "disconnected";
  const isReconnecting = status === "reconnecting";

  const heading = isDisconnected
    ? "CONNECTION LOST"
    : isReconnecting
      ? "RECONNECTING..."
      : "YOU WERE REMOVED";

  return (
    <ControllerShell
      title="Connection Status"
      step="08"
      showTagline={false}
      rightSlot={<span className="font-mono text-xs">ROOM {roomCode}</span>}
    >
      <div className="grid h-full min-h-0 w-full grid-cols-[minmax(0,1fr)_minmax(0,3fr)] gap-4">
        <div className="flex items-center justify-center rounded-2xl border border-[#232842] bg-[#121526] p-3">
          <div
            aria-hidden="true"
            className="flex aspect-square w-full max-w-28 items-center justify-center rounded-full border-2 text-4xl font-bold"
            style={{
              color: isReconnecting ? "#8175FF" : "#EF4444",
            }}
          >
            {isReconnecting ? "↻" : isDisconnected ? "!" : "⊘"}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-3">
          <h1 className="text-2xl font-bold text-white">{heading}</h1>

          <p className="text-sm leading-relaxed text-[#7D859E]">
            {isDisconnected
              ? `Room ${roomCode} stopped responding. Check your Wi-Fi before reconnecting.`
              : isReconnecting
                ? `Keep this screen open while your controller reconnects to ${roomCode}.`
                : `The host removed you from ${roomCode}. Use a different room code to play again.`}
          </p>
          <div className="flex flex-wrap gap-3">
            {isDisconnected && (
              <button
                type="button"
                onClick={onReconnect}
                className="min-h-12 min-w-12 flex-1 rounded-xl bg-[#5546F5] px-4 font-bold text-white"
              >
                RECONNECT
              </button>
            )}

            <button
              type="button"
              onClick={onJoinAnotherRoom}
              className="min-h-12 min-w-12 flex-1 rounded-xl border border-[#232842] bg-[#121526] px-4 font-bold text-white"
            >
              JOIN ANOTHER ROOM
            </button>
          </div>
        </div>
      </div>
    </ControllerShell>
  );
}
