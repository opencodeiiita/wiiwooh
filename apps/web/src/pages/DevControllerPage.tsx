import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import CalibrateScreen from "../components/controller/CalibrateScreen";
import JoinScreen, { type JoinPayload } from "../components/controller/JoinScreen";
import MotionPermissionScreen from "../components/controller/MotionPermissionScreen";
import RotateOverlay from "../components/controller/RotateOverlay";

type DevControllerState =
  | "join"
  | "motion-not-asked"
  | "motion-granted"
  | "motion-denied"
  | "motion-unsupported"
  | "motion-unavailable"
  | "calibrate-waiting"
  | "calibrate-success"
  | "rotate";

const STATES: readonly { id: DevControllerState; label: string }[] = [
  { id: "join", label: "Join" },
  { id: "motion-not-asked", label: "Motion: Ask" },
  { id: "motion-granted", label: "Motion: Granted" },
  { id: "motion-denied", label: "Motion: Denied" },
  { id: "motion-unsupported", label: "Motion: Unsupported" },
  { id: "motion-unavailable", label: "Motion: Unavailable" },
  { id: "calibrate-waiting", label: "Calibrate: Wait" },
  { id: "calibrate-success", label: "Calibrate: OK" },
  { id: "rotate", label: "Rotate Overlay" },
];

function isValidState(val: string | null): val is DevControllerState {
  return STATES.some((s) => s.id === val);
}

export default function DevControllerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramState = searchParams.get("state");
  const hideBar = searchParams.get("bar") === "0";

  const [state, setState] = useState<DevControllerState>(() =>
    isValidState(paramState) ? paramState : "join",
  );
  const [lastEvent, setLastEvent] = useState<string>("Ready");

  const activeState = isValidState(paramState) ? paramState : state;

  function selectState(next: DevControllerState) {
    setState(next);
    setSearchParams({ state: next });
  }

  function handleJoin(payload: JoinPayload) {
    setLastEvent(`onJoin(${payload.roomCode}, ${payload.name}, ${payload.color})`);
  }

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden bg-bg text-ink">
      {!hideBar && (
        <nav
          aria-label="Dev controller state switcher"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-[#232842] bg-[#0d1117] px-2 py-1"
        >
          <div className="flex items-center gap-1 overflow-x-auto">
            {STATES.map((item) => {
              const active = activeState === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectState(item.id)}
                  className={[
                    "min-h-[34px] shrink-0 cursor-pointer rounded-lg px-2.5 font-mono text-[11px] font-semibold transition-colors",
                    active
                      ? "bg-[#5b4bff] text-white"
                      : "bg-recess text-muted hover:text-white",
                  ].join(" ")}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <span
            data-testid="dev-callback-log"
            className="hidden shrink-0 font-mono text-[10px] text-[#14d9b5] lg:inline"
          >
            {lastEvent}
          </span>
        </nav>
      )}

      <div className="min-h-0 flex-1 overflow-hidden">
        {activeState === "join" && (
          <JoinScreen
            initialRoomCode="WJKP"
            takenColors={["orange"]}
            onJoin={handleJoin}
          />
        )}
        {activeState === "motion-not-asked" && (
          <MotionPermissionScreen
            status="not-asked"
            onEnableMotion={() => setLastEvent("onEnableMotion()")}
            onRetry={() => setLastEvent("onRetry()")}
          />
        )}
        {activeState === "motion-granted" && (
          <MotionPermissionScreen
            status="granted"
            onEnableMotion={() => setLastEvent("onEnableMotion()")}
            onRetry={() => setLastEvent("onRetry()")}
            onContinue={() => setLastEvent("onContinue()")}
          />
        )}
        {activeState === "motion-denied" && (
          <MotionPermissionScreen
            status="denied"
            onEnableMotion={() => setLastEvent("onEnableMotion()")}
            onRetry={() => setLastEvent("onRetry()")}
          />
        )}
        {activeState === "motion-unsupported" && (
          <MotionPermissionScreen
            status="unsupported"
            onEnableMotion={() => setLastEvent("onEnableMotion()")}
            onRetry={() => setLastEvent("onRetry()")}
          />
        )}
        {activeState === "motion-unavailable" && (
          <MotionPermissionScreen
            status="unavailable"
            onEnableMotion={() => setLastEvent("onEnableMotion()")}
            onRetry={() => setLastEvent("onRetry()")}
          />
        )}
        {activeState === "calibrate-waiting" && (
          <CalibrateScreen
            status="waiting"
            onCalibrate={() => setLastEvent("onCalibrate()")}
          />
        )}
        {activeState === "calibrate-success" && (
          <CalibrateScreen
            status="success"
            onCalibrate={() => setLastEvent("onCalibrate()")}
            onContinue={() => setLastEvent("onContinue()")}
          />
        )}
        {activeState === "rotate" && <RotateOverlay forceVisible />}
      </div>

      {/* Automatic portrait orientation overlay on all non-rotate dev states */}
      {activeState !== "rotate" && <RotateOverlay />}
    </div>
  );
}
