import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import CalibrateScreen from "./CalibrateScreen";
import JoinScreen, { isValidJoinInput, sanitizeRoomCode } from "./JoinScreen";
import MotionPermissionScreen, { type MotionPermissionState } from "./MotionPermissionScreen";
import RotateOverlay from "./RotateOverlay";

describe("JoinScreen helpers & rendering", () => {
  it("sanitizes room codes to 4 uppercase letters excluding I and O", () => {
    expect(sanitizeRoomCode("w7ikp9o")).toBe("WKP");
    expect(sanitizeRoomCode("wjkpqr")).toBe("WJKP");
    expect(sanitizeRoomCode("iIoO")).toBe("");
  });

  it("validates name, room code, and non-taken color", () => {
    expect(isValidJoinInput("WJKP", "Maya", "sky", ["orange"])).toBe(true);
    expect(isValidJoinInput("WJK", "Maya", "sky", ["orange"])).toBe(false);
    expect(isValidJoinInput("WJKP", "   ", "sky", ["orange"])).toBe(false);
    expect(isValidJoinInput("WJKP", "1234567890123", "sky", ["orange"])).toBe(false);
    expect(isValidJoinInput("WJKP", "Maya", "orange", ["orange"])).toBe(false);
  });

  it("prefills initialRoomCode and marks taken colors disabled", () => {
    const html = renderToStaticMarkup(
      <JoinScreen initialRoomCode="abio" takenColors={["orange", "pink"]} onJoin={() => {}} />,
    );
    expect(html).toContain('value="AB"');
    expect(html).toContain("P1 Orange (taken)");
    expect(html).toContain("P4 Pink (taken)");
    expect(html).toContain("Join Room");
  });
});

describe("MotionPermissionScreen", () => {
  const states: MotionPermissionState[] = [
    "not-asked",
    "granted",
    "denied",
    "unsupported",
    "unavailable",
  ];

  it("renders distinct UI across all 5 permission states", () => {
    for (const status of states) {
      const html = renderToStaticMarkup(
        <MotionPermissionScreen status={status} onEnableMotion={() => {}} onRetry={() => {}} />,
      );
      expect(html).toContain("MOTION BAY");
    }
    expect(
      renderToStaticMarkup(
        <MotionPermissionScreen status="not-asked" onEnableMotion={() => {}} onRetry={() => {}} />,
      ),
    ).toContain("Enable Motion Controls");
    expect(
      renderToStaticMarkup(
        <MotionPermissionScreen status="denied" onEnableMotion={() => {}} onRetry={() => {}} />,
      ),
    ).toContain("Retry");
    expect(
      renderToStaticMarkup(
        <MotionPermissionScreen status="unavailable" onEnableMotion={() => {}} onRetry={() => {}} />,
      ),
    ).toContain("Retry");
    expect(
      renderToStaticMarkup(
        <MotionPermissionScreen status="unsupported" onEnableMotion={() => {}} onRetry={() => {}} />,
      ),
    ).toContain("mobile phone");
  });
});

describe("CalibrateScreen & RotateOverlay", () => {
  it("renders waiting and success calibration states", () => {
    const waiting = renderToStaticMarkup(
      <CalibrateScreen status="waiting" onCalibrate={() => {}} />,
    );
    expect(waiting).toContain("Hold Phone Level At TV");
    expect(waiting).toContain("Calibrate");

    const success = renderToStaticMarkup(
      <CalibrateScreen status="success" onCalibrate={() => {}} onContinue={() => {}} />,
    );
    expect(success).toContain("Level Locked");
    expect(success).toContain("Continue");
  });

  it("renders RotateOverlay for portrait orientation", () => {
    const hiddenDefault = renderToStaticMarkup(<RotateOverlay />);
    expect(hiddenDefault).toContain("portrait:flex");
    const forced = renderToStaticMarkup(<RotateOverlay forceVisible />);
    expect(forced).toContain("Rotate Your Phone");
    expect(forced).toContain("Hold sideways like a controller");
  });
});
