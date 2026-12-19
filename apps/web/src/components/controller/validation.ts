import { PlayerName, RoomCode } from "@wiiwooh/shared";

/** Keeps only what a room code can hold: up to 4 capital letters, without I and O. */
export function cleanRoomCode(text: string): string {
  return text.toUpperCase().replace(/[^A-HJ-NP-Z]/g, "").slice(0, 4);
}

/** Uses the server's own schemas, so the phone and the server agree on what is valid. */
export function canJoin(roomCode: string, name: string, color: string | null): boolean {
  return color !== null && RoomCode.safeParse(roomCode).success && PlayerName.safeParse(name).success;
}
