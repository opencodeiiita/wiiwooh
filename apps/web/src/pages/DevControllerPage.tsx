import { useState } from "react";
import { JoinScreen } from "../components/controller/JoinScreen";
import { MotionPermissionScreen } from "../components/controller/MotionPermissionScreen";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";
import { LobbyWaitScreen } from "../components/controller/LobbyWaitScreen";
import { PlayScreen } from "../components/controller/PlayScreen";
import { SettingsScreen } from "../components/controller/SettingsScreen";
import { ConnectionStatusScreen } from "../components/controller/ConnectionStatusScreen";

type DevState =
  | "join"
  | "permission-not-asked"
  | "permission-granted"
  | "permission-denied"
  | "permission-unsupported"
  | "permission-unavailable"
  | "calibrate-waiting"
  | "calibrate-success"
  | "play"
  | "lobby-wait"
  | "settings"
  | "disconnected"
  | "reconnecting"
  | "kicked"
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
  { id: "lobby-wait", label: "Lobby" },
  { id: "play", label: "Play" },
  { id: "settings", label: "Settings" },
  { id: "disconnected", label: "Disconnected" },
  { id: "reconnecting", label: "Reconnecting" },
  { id: "kicked", label: "Kicked" },
  { id: "rotate", label: "Rotate" },
];

export default function DevControllerPage() {
  const [state, setState] = useState<DevState>("join");
  const [lastEvent, setLastEvent] = useState<string>("none");
  const [sensitivity, setSensitivity] = useState(1);
  const [deadZone, setDeadZone] = useState(0);
  const [invertX, setInvertX] = useState(false);
  const [invertY, setInvertY] = useState(false);
  const [settingsReturn, setSettingsReturn] = useState<"lobby-wait" | "play">("lobby-wait");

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
          status={
            state.replace("permission-", "") as
              "not-asked" | "granted" | "denied" | "unsupported" | "unavailable"
          }
          onEnableMotion={() => setLastEvent("onEnableMotion()")}
          onRetry={() => setLastEvent("onRetry()")}
          onContinue={() => setLastEvent("onContinue()")}
        />
      )}

      {state === "calibrate-waiting" && (
        <CalibrateScreen status="waiting" onCalibrate={() => setLastEvent("onCalibrate()")} />
      )}

      {state === "calibrate-success" && (
        <CalibrateScreen
          status="success"
          onCalibrate={() => setLastEvent("onCalibrate()")}
          onContinue={() => setLastEvent("onContinue()")}
        />
      )}

      {state === "lobby-wait" && (
        <LobbyWaitScreen
          playerName="Maya"
          playerSlot={1}
          roomCode="W7KP"
          motionReady={true}
          onSettings={() => {
            setSettingsReturn("lobby-wait");
            setLastEvent("onSettings()");
            setState("settings");
          }}
        />
      )}

      {state === "play" && (
        <PlayScreen
          playerName="Maya"
          playerSlot={1}
          onFire={() => setLastEvent("onFire()")}
          onRecenter={() => setLastEvent("onRecenter()")}
          onSettings={() => {
            setSettingsReturn("play");
            setLastEvent("onSettings()");
            setState("settings");
          }}
        />
      )}

      {state === "settings" && (
        <SettingsScreen
          playerSlot={1}
          sensitivity={sensitivity}
          deadZone={deadZone}
          invertX={invertX}
          invertY={invertY}
          onDeadZoneChange={setDeadZone}
          onInvertXChange={setInvertX}
          onInvertYChange={setInvertY}
          onSensitivityChange={(value) => {
            setSensitivity(value);
            setLastEvent(`onSensitivityChange(${value})`);
          }}
          onReset={() => {
            setSensitivity(1);
            setDeadZone(0);
            setInvertX(false);
            setInvertY(false);
            setLastEvent("onReset()");
          }}
          onDone={() => {
            setState(settingsReturn);
            setLastEvent("onDone()");
          }}
        />
      )}

      {(state === "disconnected" || state === "reconnecting" || state === "kicked") && (
        <ConnectionStatusScreen
          status={state}
          roomCode="W7KP"
          onReconnect={() => {
            setLastEvent("onReconnect()");
            setState("reconnecting");
          }}
          onJoinAnotherRoom={() => {
            setLastEvent("onJoinAnotherRoom()");
            setState("join");
          }}
        />
      )}

      <RotateOverlay forceShow={state === "rotate"} />

      {/* Compact Dev State Switcher */}
      <details className="fixed bottom-2 left-1/2 z-[60] w-max max-w-[96vw] -translate-x-1/2 rounded-xl border border-[#232842] bg-[#0a0d14]/95 backdrop-blur">
        <summary className="flex min-h-12 cursor-pointer items-center justify-center px-4 font-mono text-xs font-bold text-white">
          Dev Controls
        </summary>
        <div className="flex max-h-[60dvh] flex-wrap items-center justify-center gap-2 overflow-y-auto p-2">
          {STATES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(event) => {
                setState(item.id);
                event.currentTarget.closest("details")?.removeAttribute("open");
              }}
              className={`min-h-12 min-w-12 rounded-lg px-3 py-2 font-mono text-xs font-bold transition-colors ${
                state === item.id ? "bg-accent text-white" : "bg-recess text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
          <span className="ml-1 hidden font-mono text-[10px] text-[#14d9b5] md:inline">
            {lastEvent}
          </span>
        </div>
      </details>
    </div>
  );
}
