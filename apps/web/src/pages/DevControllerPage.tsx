import { useState } from "react";
import { JoinScreen } from "../components/controller/JoinScreen";
import { MotionPermissionScreen } from "../components/controller/MotionPermissionScreen";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";

type DevState =
  | "join"
  | "permission-not-asked"
  | "permission-granted"
  | "permission-denied"
  | "permission-unsupported"
  | "permission-unavailable"
  | "calibrate-waiting"
  | "calibrate-success"
  | "rotate";

const STATES: { id: DevState; label: string }[] = [
  { id: "join", label: "Join" },
  { id: "permission-not-asked", label: "Perm: Ask" },
  { id: "permission-granted", label: "Perm: Granted" },
  { id: "permission-denied", label: "Perm: Denied" },
  { id: "permission-unsupported", label: "Perm: Unsup" },
  { id: "permission-unavailable", label: "Perm: Unavail" },
  { id: "calibrate-waiting", label: "Cal: Wait" },
  { id: "calibrate-success", label: "Cal: OK" },
  { id: "rotate", label: "Rotate" },
];

export default function DevControllerPage() {
  const [state, setState] = useState<DevState>("join");
  const [lastEvent, setLastEvent] = useState<string>("none");

  return (
    <div className="relative">
      {state === "join" && (
        <JoinScreen
          initialRoomCode="W7KP"
          takenColors={["orange"]}
          onJoin={(payload) =>
            setLastEvent(`onJoin(${payload.roomCode}, ${payload.name}, ${payload.color})`)
          }
        />
      )}

      {state.startsWith("permission-") && (
        <MotionPermissionScreen
          status={state.replace("permission-", "") as
            | "not-asked"
            | "granted"
            | "denied"
            | "unsupported"
            | "unavailable"}
          onEnableMotion={() => setLastEvent("onEnableMotion()")}
          onRetry={() => setLastEvent("onRetry()")}
          onContinue={() => setLastEvent("onContinue()")}
        />
      )}

      {state === "calibrate-waiting" && (
        <CalibrateScreen
          status="waiting"
          onCalibrate={() => setLastEvent("onCalibrate()")}
        />
      )}

      {state === "calibrate-success" && (
        <CalibrateScreen
          status="success"
          onCalibrate={() => setLastEvent("onCalibrate()")}
          onContinue={() => setLastEvent("onContinue()")}
        />
      )}

      <RotateOverlay forceShow={state === "rotate"} />

      {/* Compact Dev State Switcher */}
      <div className="fixed bottom-2 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-xl border border-[#232842] bg-[#0a0d14]/90 px-2 py-1.5 backdrop-blur">
        {STATES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setState(item.id)}
            className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
              state === item.id
                ? "bg-accent text-white"
                : "bg-recess text-muted hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-1 hidden font-mono text-[10px] text-[#14d9b5] md:inline">
          {lastEvent}
        </span>
      </div>
    </div>
  );
}
