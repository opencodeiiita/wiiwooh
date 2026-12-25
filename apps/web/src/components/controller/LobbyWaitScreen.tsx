import { ControllerShell } from "./ControllerShell";

type LobbyWaitScreenProps = {
  playerName: string;
  playerSlot: 1 | 2 | 3 | 4;
  roomCode: string;
  motionReady: boolean;
  onSettings: () => void;
};

export function LobbyWaitScreen(props: LobbyWaitScreenProps) {
  const playerColors = {
    1: "#38BDF8",
    2: "#FB923C",
    3: "#4ADE80",
    4: "#F472B6",
  };

  const playerColor = playerColors[props.playerSlot];
  const initial = props.playerName.charAt(0).toUpperCase();
  const playerShapes = {
    1: "circle(50%)",
    2: "polygon(50% 0, 100% 100%, 0 100%)",
    3: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)",
    4: "inset(0)",
  };
  return (
    <ControllerShell
      title="Room Linked"
      step="04"
      showTagline={false}
      rightSlot={
        <button
          type="button"
          aria-label="Controller settings"
          onClick={props.onSettings}
          className="size-12 rounded-xl border border-[#232842]"
        >
          ⚙
        </button>
      }
    >
      <div className="grid w-full grid-cols-[1fr_2fr] gap-4">
        {
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#232842] p-4">
            <div
              className="flex size-20 items-center justify-center text-4xl font-bold text-[#0D1117]"
              style={{
                backgroundColor: playerColor,
                clipPath: playerShapes[props.playerSlot],
              }}
            >
              <span className={props.playerSlot === 2 ? "translate-y-2" : ""}>{initial}</span>
            </div>

            <span className="font-mono text-sm font-bold" style={{ color: playerColor }}>
              PLAYER 0{props.playerSlot}
            </span>
          </div>
        }

        {
          <div className="flex min-w-0 flex-col justify-center gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-lg border border-[#232842] px-3 py-2">
                <span className="mr-3 text-xs text-[#7D859E]">ROOM</span>

                <span className="font-mono text-lg font-bold text-white">{props.roomCode}</span>
              </div>

              <div
                role="status"
                className={`rounded-lg border border-[#232842] px-3 py-2 text-xs font-bold ${
                  props.motionReady ? "text-[#14D9B5]" : "text-[#F59E0B]"
                }`}
              >
                {props.motionReady ? "MOTION READY" : "MOTION NOT READY"}
              </div>
            </div>

            <h2 className="break-words text-3xl font-bold text-white">{props.playerName}</h2>

            <p className="text-xl font-bold text-white">YOU’RE IN — WAITING FOR HOST</p>
          </div>
        }
      </div>
    </ControllerShell>
  );
}
