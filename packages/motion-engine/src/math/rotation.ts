// Row-major 3x3 matrices. A matrix from fromEuler() maps DEVICE vectors into the REFERENCE frame.
// Device: x = right of screen, y = top of screen, z = out of the screen.
// Reference: z = up (against gravity); x and y are horizontal. Their heading is only
// east/north for absolute orientation. Relative events may start at any heading,
// which is why the pointer uses the difference from calibration.
export type Mat3 = [number, number, number, number, number, number, number, number, number];
export type Vec3 = [number, number, number];

const RAD = Math.PI / 180;

export function multiply(a: Mat3, b: Mat3): Mat3 {
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0] as Mat3;
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return out;
}

export const transpose = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

export const apply = (m: Mat3, [x, y, z]: Vec3): Vec3 => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z,
];

/** DeviceOrientation angles in degrees. Intrinsic Z-X'-Y'': R = Rz(alpha) Rx(beta) Ry(gamma). */
export function fromEuler(alpha: number, beta: number, gamma: number): Mat3 {
  const ca = Math.cos(alpha * RAD), sa = Math.sin(alpha * RAD);
  const cb = Math.cos(beta * RAD), sb = Math.sin(beta * RAD);
  const cg = Math.cos(gamma * RAD), sg = Math.sin(gamma * RAD);
  const rz: Mat3 = [ca, -sa, 0, sa, ca, 0, 0, 0, 1];
  const rx: Mat3 = [1, 0, 0, 0, cb, -sb, 0, sb, cb];
  const ry: Mat3 = [cg, 0, sg, 0, 1, 0, -sg, 0, cg];
  return multiply(multiply(rz, rx), ry);
}
