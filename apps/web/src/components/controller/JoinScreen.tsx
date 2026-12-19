import { useState } from "react";
import { PlayerJoin, ROOM_CODE_LEN } from "@wiiwooh/shared";
import { PLAYER_HEX, type PlayerColor } from "../../theme/playerColors";
import { Frame } from "./Frame";

interface JoinProps {
  initialRoomCode?: string;
  takenColors: readonly PlayerColor[];
  onJoin: (player: PlayerJoin) => void;
}

const players = ["sky", "orange", "green", "pink"] as const;

export function JoinScreen({ initialRoomCode = "", takenColors, onJoin }: JoinProps) {
  const [roomCode, setCode] = useState(initialRoomCode.toUpperCase());
  const [cursor, setCursor] = useState(0);
  const [name, setName] = useState("");
  const [color, setColor] = useState<PlayerColor>();
  const selected = color && !takenColors.includes(color) ? color : undefined;
  const join = PlayerJoin.safeParse({ roomCode, name, color: selected });

  return (
    <Frame title="JOIN A ROOM" step="01">
      <form
        className="deck join-grid"
        onSubmit={(event) => {
          event.preventDefault();
          if (join.success) onJoin(join.data);
        }}
      >
        <label>
          ROOM CODE
          <span className="code-field">
            <input
              aria-label="Room code"
              aria-describedby="code-hint"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={ROOM_CODE_LEN}
              value={roomCode}
              onSelect={(event) => setCursor(event.currentTarget.selectionStart ?? 0)}
              onChange={(event) => {
                setCursor(event.target.selectionStart ?? 0);
                setCode(event.target.value.toUpperCase());
              }}
            />
            <span className="code-boxes" aria-hidden>
              {Array.from({ length: ROOM_CODE_LEN }, (_, index) => (
                <span
                  key={index}
                  className={index === Math.min(cursor, ROOM_CODE_LEN - 1) ? "current" : undefined}
                >
                  {roomCode[index]}
                </span>
              ))}
            </span>
          </span>
        </label>
        <fieldset>
          <legend>CHOOSE YOUR PLAYER</legend>
          <div className="mt-1 flex justify-between">
            {players.map((choice, i) => {
              const active = choice === selected;
              const taken = takenColors.includes(choice);
              const hex = PLAYER_HEX[choice];
              return (
                <button
                  key={choice}
                  type="button"
                  aria-label={choice}
                  aria-pressed={active}
                  disabled={taken}
                  onClick={() => setColor(choice)}
                  className="swatch"
                  style={{
                    color: active ? "var(--color-bg)" : hex,
                    backgroundColor: active ? hex : "var(--color-bg)",
                    borderColor: active ? "var(--color-ink)" : hex,
                  }}
                >
                  <span aria-hidden className="block text-xl leading-5">
                    {taken ? "×" : ["●", "▲", "◆", "■"][i]}
                  </span>
                  P{i + 1}
                </button>
              );
            })}
          </div>
        </fieldset>
        <label>
          PLAYER NAME
          <input
            maxLength={12}
            value={name}
            placeholder="Your name"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button className="action self-end" disabled={!join.success}>
          JOIN ROOM
        </button>
        <small id="code-hint">4 LETTERS · NO I OR O</small>
        <small aria-live="polite" className="font-mono text-accent">
          {selected
            ? "PLAYER 0" + (players.indexOf(selected) + 1) + " SELECTED"
            : takenColors.length === players.length
              ? "ALL COLOURS TAKEN"
              : "SELECT A COLOUR"}
        </small>
      </form>
    </Frame>
  );
}
