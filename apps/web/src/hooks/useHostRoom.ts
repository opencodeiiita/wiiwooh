import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { EVENTS, type Ack, type ActionRelay, type PointerRelay, type RoomStatePayload } from "@wiiwooh/shared";
import { inputAdapter } from "../games/systems/InputAdapter";
import type { PlayerColor } from "../theme/playerColors";

export type SlotPlayer = { id: string; name: string; color: PlayerColor; ready: boolean };

const HOST_TOKEN_KEY = "wiiwooh:hostToken";
const MOCK = new URLSearchParams(location.search).has("mock");
const MOCK_PLAYERS: SlotPlayer[] = [
  { id: "1", name: "Aviral", color: "sky", ready: true },
  { id: "2", name: "Riya", color: "orange", ready: false },
];

type CreateAck = Ack<{ code: string; hostToken: string }>;

// Adapt field names here if typecheck complains (see note below)
const toSlots = (s: RoomStatePayload): SlotPlayer[] =>
  s.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    ready: p.connected && p.motionReady,
  }));

export function useHostRoom() {
  const [ip, setIp] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(MOCK ? "W8K4" : null);
  const [players, setPlayers] = useState<SlotPlayer[]>(MOCK ? MOCK_PLAYERS : []);
  const [error, setError] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomStatePayload | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    fetch("/api/network")
      .then((r) => r.json())
      .then((d: { ip: string }) => setIp(d.ip))
      .catch(() => setIp(location.hostname));
  }, []);

useEffect(() => {
    if (MOCK) return;
    const socket = io(); // same origin → Vite proxies /socket.io to :3001
    socketRef.current = socket;

    // Fires on first connect AND after every auto-reconnect → reclaims the same room
    socket.on("connect", () => {
      const hostToken = sessionStorage.getItem(HOST_TOKEN_KEY);
      socket.emit(EVENTS.roomCreate, hostToken ? { hostToken } : {}, (res: CreateAck) => {
        if (!res.ok) return setError(res.error);
        sessionStorage.setItem(HOST_TOKEN_KEY, res.hostToken);
        setCode(res.code);
        setError(null);
      });
    });
    socket.on(EVENTS.roomState, (s: RoomStatePayload) => {
      setRoom(s);
      setPlayers(toSlots(s));
      s.players.filter((p) => !p.connected).forEach((p) => inputAdapter.removePlayer(p.id));
    });
    socket.on(EVENTS.inputPointer, (p: PointerRelay) => inputAdapter.pushPointer(p));
    socket.on(EVENTS.inputAction, (a: ActionRelay) => inputAdapter.pushAction(a));
    socket.on(EVENTS.error, (e: { message: string }) => setError(e.message));
    socket.on("disconnect", () => setError("Connection lost, reconnecting…"));

    return () => {
      socket.disconnect(); // StrictMode: first dev mount's socket is closed here
    };
  }, []);

  const portSuffix = location.port ? `:${location.port}` : "";
  const joinUrl = ip && code ? `${location.protocol}//${ip}${portSuffix}/play?room=${code}` : null;

  // Start needs every connected player ready, matching the server's check
  const connected = room?.players.filter((p) => p.connected) ?? [];
  const canStart = connected.length > 0 && connected.every((p) => p.motionReady);

  const start = () => {
    inputAdapter.reset();
    socketRef.current?.emit(EVENTS.roomStart, { game: "target-rush" }, (res: Ack) => {
      if (!res.ok) setError(res.error);
    });
  };
  // Temporary: end the test round with no scores and return to the lobby
  const stop = () => {
    socketRef.current?.emit(EVENTS.gameResult, { results: [] }, (res: Ack) => {
      if (!res.ok) return setError(res.error);
      socketRef.current?.emit(EVENTS.roomBackToLobby, {});
    });
  };

  return { code, joinUrl, players, error, room, canStart, start, stop };
}
