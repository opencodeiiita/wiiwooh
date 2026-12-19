import { describe, expect, it } from "vitest";
import { canJoin, cleanRoomCode } from "./validation";

describe("cleanRoomCode", () => {
  it("uppercases and drops I, O, digits and extra letters", () => {
    expect(cleanRoomCode("ab i1o-cdef")).toBe("ABCD");
  });
});

describe("canJoin", () => {
  it("needs a full code, a name of 1 to 12 characters and a colour", () => {
    expect(canJoin("WKPQ", "Maya", "sky")).toBe(true);
    expect(canJoin("WKP", "Maya", "sky")).toBe(false);
    expect(canJoin("WKPQ", "   ", "sky")).toBe(false);
    expect(canJoin("WKPQ", "a".repeat(13), "sky")).toBe(false);
    expect(canJoin("WKPQ", "Maya", null)).toBe(false);
  });
});
