import { describe, expect, it } from "vitest";
import {
  clampDeadZone,
  clampSensitivity,
  formatRetryBadge,
  formatRoomCodeSpaced,
  getPlayerSlotMeta,
} from "./controllerMeta";

describe("controller post-setup helpers", () => {
  it("clamps sensitivity between 0.5 and 2.0 in 0.1 steps", () => {
    expect(clampSensitivity(0.1)).toBe(0.5);
    expect(clampSensitivity(1.44)).toBe(1.4);
    expect(clampSensitivity(3.0)).toBe(2.0);
  });

  it("clamps dead zone angle between 0 and 20 degrees", () => {
    expect(clampDeadZone(-5)).toBe(0);
    expect(clampDeadZone(8.4)).toBe(8);
    expect(clampDeadZone(29)).toBe(20);
  });

  it("maps each player color to its slot label and hex", () => {
    expect(getPlayerSlotMeta("sky").slotLabel).toBe("PLAYER 01");
    expect(getPlayerSlotMeta("orange").slotNumber).toBe(2);
    expect(getPlayerSlotMeta("green").hex).toBe("#4ADE80");
    expect(getPlayerSlotMeta("pink").shape).toBe("square");
  });

  it("formats room code spacing and retry counter badge", () => {
    expect(formatRoomCodeSpaced("w7kp")).toBe("W 7 K P");
    expect(formatRetryBadge(2, 5)).toBe("RETRY 02 / 05");
    expect(formatRetryBadge(9, 5)).toBe("RETRY 05 / 05");
  });
});
