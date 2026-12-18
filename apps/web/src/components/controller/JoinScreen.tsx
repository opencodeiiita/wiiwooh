import { useState } from "react";

type JoinScreenProps = {
  initialRoomCode?: string;
  takenPlayers?: number[];
  onJoin: (
    roomCode: string,
    playerName: string,
    player: number
  ) => void;
};

export default function JoinScreen({
  initialRoomCode = "",
  takenPlayers = [],
  onJoin,
}: JoinScreenProps) {const [roomCode, setRoomCode] = useState(
  initialRoomCode.toUpperCase().slice(0, 4)
);
  const [playerName, setPlayerName] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState<number | null>(null);

  const colors = ["#38BDF8", "#FB923C", "#4ADE80", "#F472B6"];
  const shapes = ["●", "▲", "◆", "■"];

  const isRoomCodeValid = /^[A-HJ-NP-Z]{4}$/.test(roomCode);
  const isNameValid = playerName.trim().length >= 1;

  const canJoin =
  isRoomCodeValid &&
  isNameValid &&
  selectedPlayer !== null &&
  !takenPlayers.includes(selectedPlayer);

  return (
    <div className="flex flex-1 items-center justify-center p-2">
      <div className="bg-surface border border-accent rounded-2xl p-3 w-full max-w-3xl">

        <h1 className="text-xl font-bold mb-3">
          Join a Room
        </h1>

        <div className="grid grid-cols-2 gap-3">

          <div className="flex flex-col gap-2">
            <label htmlFor="room-code">Room Code</label>

            <input
              id="room-code"
              type="text"
              value={roomCode}
              placeholder="ABCD"
              onChange={(e) =>
                setRoomCode(e.target.value.toUpperCase())
              }
              maxLength={4}
              className="bg-bg border border-muted rounded-lg p-3 font-mono"
            />

            <label htmlFor="player-name">Player Name</label>

            <input
              id="player-name"
              type="text"
              value={playerName}
              placeholder="Enter your name"
              onChange={(e) =>
                setPlayerName(e.target.value)
              }
              maxLength={12}
              className="bg-bg border border-muted rounded-lg p-3"
            />
          </div>

          <div className="flex flex-col gap-2">
            <h2>Choose Your Player</h2>

            <div className="flex gap-2">
              {colors.map((color, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={takenPlayers.includes(index)}
                  onClick={() => setSelectedPlayer(index)}
                  aria-pressed={selectedPlayer === index}
                  className="rounded-lg min-w-12 min-h-12 p-2 disabled:opacity-30"
                  style={{
                    color: color,
                    border: `2px solid ${color}`,
                    backgroundColor:
                      selectedPlayer === index
                        ? "#29304A"
                        : "transparent",
                  }}
                >
                  <div className="text-xl">{shapes[index]}</div>
                  P{index + 1}
                </button>
              ))}
            </div>

            <button
  disabled={!canJoin}
  onClick={() => {
    if (canJoin && selectedPlayer !== null) {
      onJoin(roomCode, playerName.trim(), selectedPlayer);
    }
  }}
  className="bg-accent rounded-lg min-h-12
             font-bold disabled:opacity-40"
>
  Join Room
</button>
          </div>

        </div>
      </div>
    </div>
  );
}