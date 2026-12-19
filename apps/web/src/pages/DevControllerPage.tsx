import { useState } from "react";
import CalibrateScreen from "../components/controller/CalibrateScreen";
import JoinScreen from "../components/controller/JoinScreen";
import MotionScreen, { type MotionState } from "../components/controller/MotionScreen";
import RotateOverlay from "../components/controller/RotateOverlay";

const MOTION: MotionState[] = ["not-asked", "granted", "denied", "unsupported", "unavailable"];
const STATES = ["join", ...MOTION.map((state) => `motion-${state}`), "calibrate-waiting", "calibrate-success"];

/** Development only: shows every controller state with fake data. */
export default function DevControllerPage() {
  const [screen, setScreen] = useState(() => new URLSearchParams(location.search).get("state") ?? "join");
  const [lastCall, setLastCall] = useState("");
  const motion = MOTION.find((state) => screen === `motion-${state}`);

  return (
    <>
      {screen === "join" && (
        <JoinScreen
          initialRoomCode={new URLSearchParams(location.search).get("code") ?? ""}
          takenColors={["orange"]}
          onJoin={(details) => setLastCall(`onJoin ${JSON.stringify(details)}`)}
        />
      )}
      {motion && <MotionScreen state={motion} onEnable={() => setLastCall("onEnable")} onRetry={() => setLastCall("onRetry")} />}
      {screen.startsWith("calibrate-") && (
        <CalibrateScreen
          state={screen === "calibrate-success" ? "success" : "waiting"}
          onCalibrate={() => {
            setLastCall("onCalibrate");
            setScreen("calibrate-success");
          }}
        />
      )}
      <RotateOverlay />

      <select
        aria-label="Preview state"
        value={screen}
        onChange={(event) => setScreen(event.target.value)}
        className="fixed right-4 top-2 z-[60] h-12 rounded-lg bg-pill px-3 text-sm"
      >
        {STATES.map((state) => (
          <option key={state}>{state}</option>
        ))}
      </select>
      {lastCall && (
        <output className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] text-center font-mono text-xs text-accent">{lastCall}</output>
      )}
    </>
  );
}
