// TEMPORARY tilt mapping for the end-to-end path. Replace with @wiiwooh/motion-engine.
// Aims with the back of the phone (device -Z), so beta/gamma flips do not affect it.
const RAD = Math.PI / 180;
const RANGE_X = 25 * RAD; // turn this far from centre to reach the edge
const RANGE_Y = 18 * RAD;

export type Aim = { yaw: number; pitch: number };

export function aimFrom(alpha: number, beta: number, gamma: number): Aim {
  const a = alpha * RAD, b = beta * RAD, g = gamma * RAD;
  const fx = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g));
  const fy = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g));
  const fz = -(Math.cos(b) * Math.cos(g));
  return { yaw: Math.atan2(fx, fy), pitch: Math.asin(Math.max(-1, Math.min(1, fz))) };
}

export function toPointer(now: Aim, neutral: Aim) {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const d = now.yaw - neutral.yaw;
  const yaw = Math.atan2(Math.sin(d), Math.cos(d)); // handles the 360° wrap
  return { x: clamp(yaw / RANGE_X), y: clamp((neutral.pitch - now.pitch) / RANGE_Y) };
}
