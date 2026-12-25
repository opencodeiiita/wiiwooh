import { apply, fromEuler, type Mat3 } from "../math/rotation";

const RAD = Math.PI / 180;
const RANGE_X = 25 * RAD; // turn this far from centre to reach the edge
const RANGE_Y = 18 * RAD;
const MAX_NEUTRAL_PITCH = 60 * RAD; // provisional: confirm on real phones

export type OrientationSample = { alpha: number | null; beta: number | null; gamma: number | null };
export type CalibrationState = { referenceRotation: Mat3; sensitivity: number; calibratedAt: number };

function rotationOf({ alpha, beta, gamma }: OrientationSample): Mat3 | null {
  if (alpha === null || beta === null || gamma === null) return null;
  if (![alpha, beta, gamma].every(Number.isFinite)) return null;
  return fromEuler(alpha, beta, gamma);
}

/** Where the back of the phone points (device -Z), as yaw and pitch in the reference frame. */
function aimOf(m: Mat3) {
  const [x, y, z] = apply(m, [0, 0, -1]);
  return { yaw: Math.atan2(x, y), pitch: Math.asin(Math.max(-1, Math.min(1, z))) };
}

export type CalibrationFailure = "invalid-reading" | "invalid-settings" | "too-steep";
export type CalibrationResult =
  | { ok: true; state: CalibrationState }
  | { ok: false; reason: CalibrationFailure };

export function calibrate(sample: OrientationSample, calibratedAt: number, sensitivity = 1): CalibrationResult {
  const referenceRotation = rotationOf(sample);
  if (!referenceRotation) return { ok: false, reason: "invalid-reading" };
  if (!isValidSettings(sensitivity, calibratedAt)) return { ok: false, reason: "invalid-settings" };
  if (Math.abs(aimOf(referenceRotation).pitch) > MAX_NEUTRAL_PITCH) return { ok: false, reason: "too-steep" };
  return { ok: true, state: { referenceRotation, sensitivity, calibratedAt } };
}

const isValidSettings = (sensitivity: number, calibratedAt: number) =>
  Number.isFinite(sensitivity) && sensitivity > 0 && Number.isFinite(calibratedAt);

/** Restored JSON is untrusted: NaN and Infinity come back as null. */
const isValidCalibration = ({ referenceRotation: m, sensitivity, calibratedAt }: CalibrationState) =>
  Array.isArray(m) && m.length === 9 && m.every(Number.isFinite) && isValidSettings(sensitivity, calibratedAt);

/** x: -1 left, +1 right. y: -1 top, +1 bottom. Returns null for a missing reading. */
export function toPointer(sample: OrientationSample, cal: CalibrationState) {
  const rotation = rotationOf(sample);
  if (!rotation || !isValidCalibration(cal)) return null;
  const now = aimOf(rotation);
  const neutral = aimOf(cal.referenceRotation);
  const d = now.yaw - neutral.yaw;
  const yaw = Math.atan2(Math.sin(d), Math.cos(d)); // handles the 360 degree wrap
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    x: clamp((yaw / RANGE_X) * cal.sensitivity),
    y: clamp(((neutral.pitch - now.pitch) / RANGE_Y) * cal.sensitivity),
  };
}
