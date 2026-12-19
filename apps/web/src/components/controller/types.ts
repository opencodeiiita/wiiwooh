export type MotionPermissionState =
  | "not-asked"
  | "granted"
  | "denied"
  | "unsupported"
  | "unavailable";

export type CalibrateState = "waiting" | "success";

export interface ControllerCallbacks {
  onJoin?: (name: string, code: string, colorIndex: number) => void;
  onEnableMotion?: () => void;
  onRetryMotion?: () => void;
  onCalibrate?: () => void;
  onRecenter?: () => void;
}
