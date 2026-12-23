import { useMemo } from "react";
import { MAX_PLAYERS } from "@wiiwooh/shared";
import JoinDock from "../components/JoinDock";
import PlayerSlot from "../components/PlayerSlot";
import PhaserGame from "../games/PhaserGame";
import { useHostRoom } from "../hooks/useHostRoom";

// test-only dot colours for the placeholder scene
const DOT_COLORS = { orange: "#FB923C", sky: "#38BDF8", green: "#4ADE80", pink: "#F472B6" };

export default function HostPage() {
  const { code, joinUrl, players, error, room, canStart, start, stop } = useHostRoom();
  const scenePlayers = useMemo(
    () => (room?.players ?? []).map((p) => ({ id: p.id, name: p.name, color: DOT_COLORS[p.color] })),
    [room],
  );
  const readyCount = players.filter((p) => p.ready).length;
  const allReady = players.length > 0 && readyCount === players.length;

  if (room && (room.state === "countdown" || room.state === "playing")) {
    return (
      <main className="relative h-screen w-screen">
        <PhaserGame players={scenePlayers} />
        <p className="absolute left-4 top-4 text-muted">{room.state === "countdown" ? "Get ready…" : "Move your phone"}</p>
        {room.state === "playing" && (
          <button className="absolute right-4 top-4 rounded-full bg-accent px-5 py-2 font-semibold text-ink" onClick={stop}>
            End test
          </button>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col items-center px-10 pb-48 pt-14">
      <h1 className="font-pixel text-[40px] tracking-[0.06em]">wiiwooh</h1>
      <span className="mt-5 rounded-full bg-pill px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
        {allReady ? `${players.length} / ${players.length} ready` : `${players.length} / ${MAX_PLAYERS} players`}
      </span>
   {error && <p className="mt-3 text-sm text-muted">{error}</p>}

      <section className="mt-14 grid w-full grid-cols-4 gap-6">
        {Array.from({ length: MAX_PLAYERS }, (_, i) => (
          <PlayerSlot key={players[i]?.id ?? `empty-${i}`} index={i} player={players[i]} />
        ))}
      </section>

      {canStart && (
        <button
          className="animate-join mt-12 h-[52px] rounded-full bg-accent px-9 font-semibold text-ink shadow-[0_0_28px_rgba(124,140,255,0.45)] transition hover:brightness-110"
          onClick={start}
        >
          Start Game
        </button>
      )}

      <JoinDock url={joinUrl} code={code} />
    </main>
  );
}
