import { useState } from "react";
import { PLAYER_COLORS } from "@wiiwooh/shared";
import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import ActionButton from "./ActionButton";
import ControllerFrame from "./ControllerFrame";
import { canJoin, cleanRoomCode } from "./validation";

// A shape per player, so the colours can be told apart without seeing colour
const SHAPES: Record<PlayerColor, string> = { orange: "▲", sky: "●", green: "◆", pink: "■" };

const FIELD =
  "h-14 w-full rounded-xl border-2 border-white/10 bg-recess px-4 outline-none focus:border-accent";

export interface JoinDetails {
  roomCode: string;
  name: string;
  color: PlayerColor;
}

interface Props {
  initialRoomCode?: string;
  takenColors?: readonly PlayerColor[];
  onJoin: (details: JoinDetails) => void;
}

export default function JoinScreen({ initialRoomCode = "", takenColors = [], onJoin }: Props) {
  const [roomCode, setRoomCode] = useState(() => cleanRoomCode(initialRoomCode));
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<PlayerColor | null>(null);
  // Someone else may take the picked colour while this player is still typing
  const color = picked && !takenColors.includes(picked) ? picked : null;
  const ready = canJoin(roomCode, name, color);

  return (
    <ControllerFrame title="Join a room">
      <form
        className="grid h-full grid-cols-2 gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && color) onJoin({ roomCode, name: name.trim(), color });
        }}
      >
        <div className="flex flex-col justify-center gap-3">
          <label className="text-xs font-semibold uppercase text-muted">
            Room code
            <input
              className={`${FIELD} mt-1 font-mono text-2xl font-bold tracking-[0.5em] text-ink`}
              value={roomCode}
              onChange={(event) => setRoomCode(cleanRoomCode(event.target.value))}
              placeholder="ABCD"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className="text-xs font-semibold uppercase text-muted">
            Player name
            <input
              className={`${FIELD} mt-1 text-lg font-semibold normal-case text-ink`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="1 to 12 characters"
              maxLength={12}
              autoComplete="off"
            />
          </label>
        </div>

        <div className="flex flex-col justify-center gap-3">
          <fieldset>
            <legend className="mb-2 text-xs font-semibold uppercase text-muted">Choose your colour</legend>
            <div className="flex gap-3">
              {PLAYER_COLORS.map((option) => {
                const taken = takenColors.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={taken}
                    aria-pressed={color === option}
                    aria-label={taken ? `${option}, taken` : option}
                    onClick={() => setPicked(option)}
                    className="flex size-16 flex-col items-center justify-center rounded-xl border-4 border-transparent bg-recess text-2xl aria-pressed:border-white disabled:opacity-30"
                    style={{ color: PLAYER_HEX[option] }}
                  >
                    {SHAPES[option]}
                    <span className="text-[10px] font-bold uppercase">{taken ? "Taken" : option}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <ActionButton type="submit" disabled={!ready}>
            Join room
          </ActionButton>
        </div>
      </form>
    </ControllerFrame>
  );
}
