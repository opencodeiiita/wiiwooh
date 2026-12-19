import { useState } from "react";
import ControllerFrame from "../components/controller/ControllerFrame";
import JoinScreen from "../components/controller/JoinScreen";
import MotionScreen from "../components/controller/MotionScreen";
import CalibrateScreen from "../components/controller/CalibrateScreen";
import RotateOverlay from "../components/controller/RotateOverlay";
import type { CalibrateState, MotionPermissionState } from "../components/controller/types";

type Screen = "join" | "motion" | "calibrate" | "rotate";

const SCREENS: { id: Screen; label: string }[] = [
  { id: "join", label: "Join" },
  { id: "motion", label: "Motion" },
  { id: "calibrate", label: "Calibrate" },
  { id: "rotate", label: "Rotate overlay" },
];

const MOTION_STATES: MotionPermissionState[] = [
  "not-asked",
  "granted",
  "denied",
  "unsupported",
  "unavailable",
];

export default function DevControllerPage() {
  const [screen, setScreen] = useState<Screen>("join");
  const [motionState, setMotionState] = useState<MotionPermissionState>("not-asked");
  const [calibrateState, setCalibrateState] = useState<CalibrateState>("waiting");
  const [takenColors] = useState<number[]>([3]); // P4 taken in the demo
  const [log, setLog] = useState<string[]>([]);

  const push = (msg: string) => setLog((l) => [...l.slice(-4), msg]);

  return (
    <div className="relative h-screen w-screen bg-[#0D1117]">
      {/* Dev-only state switcher */}
      <div className="absolute left-3 top-3 z-40 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/60 p-2 text-xs">
        <span className="px-1 font-mono text-[#14D9B5]">DEV</span>
        {SCREENS.map((s) => (
          <button
            key={s.id}
            onClick={() => setScreen(s.id)}
            className={`min-h-12 min-w-12 rounded-lg px-3 py-2 font-semibold transition ${
              screen === s.id ? "bg-[#5B4BFF] text-white" : "bg-white/5 text-[#7D859E] hover:text-white"
            }`}
          >
            {s.label}
          </button>
        ))}
        {screen === "motion" &&
          MOTION_STATES.map((m) => (
            <button
              key={m}
              onClick={() => setMotionState(m)}
              className={`min-h-12 min-w-12 rounded-lg px-3 py-2 font-mono text-[10px] transition ${
                motionState === m ? "bg-[#14D9B5] text-black" : "bg-white/5 text-[#7D859E] hover:text-white"
              }`}
            >
              {m}
            </button>
          ))}
        {screen === "calibrate" && (
          <button
            onClick={() => setCalibrateState((s) => (s === "waiting" ? "success" : "waiting"))}
            className="min-h-12 min-w-12 rounded-lg bg-white/5 px-3 py-2 font-semibold text-[#7D859E] hover:text-white"
          >
            toggle: {calibrateState}
          </button>
        )}
      </div>

      {/* Callback log */}
      <div className="absolute bottom-3 left-3 z-40 max-w-xs rounded-xl border border-white/10 bg-black/60 p-3 font-mono text-[10px] text-[#7D859E]">
        {log.length === 0 ? "callbacks appear here" : log.map((l, i) => <div key={i}>{l}</div>)}
      </div>

      <ControllerFrame>
        {screen === "join" && (
          <JoinScreen
            initialRoomCode="K1T"
            takenColors={takenColors}
            onJoin={(name, code, color) => {
              push(`join name="${name}" code="${code}" color=P${color + 1}`);
              setScreen("motion");
            }}
          />
        )}
        {screen === "motion" && (
          <MotionScreen
            state={motionState}
            onEnableMotion={() => {
              push("enable motion");
              setMotionState("granted");
            }}
            onRetryMotion={() => {
              push("retry motion");
              setMotionState("not-asked");
            }}
          />
        )}
        {screen === "calibrate" && (
          <CalibrateScreen
            state={calibrateState}
            onCalibrate={() => {
              push("calibrate");
              setCalibrateState("success");
            }}
            onRecenter={() => push("recenter")}
          />
        )}
        {screen === "rotate" && <RotateOverlay />}
      </ControllerFrame>
    </div>
  );
}
