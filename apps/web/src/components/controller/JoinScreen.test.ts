import { describe, expect, it } from "vitest";
import { sanitizeRoomCode } from "./JoinScreen";

describe("sanitizeRoomCode", () => {
  it("converts letters to uppercase and caps at 4 characters", () => {
    expect(sanitizeRoomCode("wpkmxy")).toBe("WPKM");
  });

  it("strips I, O, digits, and symbols", () => {
    expect(sanitizeRoomCode("i1o2a-b!c0d")).toBe("ABCD");
  });

  it("returns empty string for invalid-only input", () => {
    expect(sanitizeRoomCode("IOio1234!@#")).toBe("");
  });
});
