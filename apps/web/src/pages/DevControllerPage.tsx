import { useState } from "react";
import { JoinScreen } from "../components/controller/JoinScreen";
import { MotionPermissionScreen } from "../components/controller/MotionPermissionScreen";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";
import { LobbyWaitScreen } from "../components/controller/LobbyWaitScreen";
import { PlayScreen } from "../components/controller/PlayScreen";
import {
  DEFAULT_DEAD_ZONE,
  DEFAULT_SENSITIVITY,
  SettingsScreen,
} from "../components/controller/SettingsScreen";
import { StatusScreen } from "../components/controller/StatusScreen";

type DevState =
  | "join"
  | "permission-not-asked"
  | "permission-granted"
  | "permission-denied"
  | "permission-unsupported"
  | "permission-unavailable"
  | "calibrate-waiting"
  | "calibrate-success"
  | "lobby-wait"
  | "play"
  | "settings"
  | "status-disconnected"
  | "status-reconnecting"
  | "status-kicked"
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
  { id: "status-disconnected", label: "Stat: Disc" },
  { id: "status-reconnecting", label: "Stat: Recon" },
  { id: "status-kicked", label: "Stat: Kick" },
  { id: "rotate", label: "Rotate" },
];

export default function DevControllerPage() {
  const [state, setState] = useState<DevState>("join");
  const [returnState, setReturnState] = useState<DevState>("play");
  const [lastEvent, setLastEvent] = useState<string>("none");
  const [sensitivity, setSensitivity] = useState(DEFAULT_SENSITIVITY);
  const [deadZone, setDeadZone] = useState(DEFAULT_DEAD_ZONE);
  const [invertX, setInvertX] = useState(false);
  const [invertY, setInvertY] = useState(true);

  const openSettingsFrom = (origin: DevState) => {
    setReturnState(origin);
    setState("settings");
    setLastEvent("onOpenSettings()");
  };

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

      {state === "lobby-wait" && (
        <LobbyWaitScreen
          roomCode="W7KP"
          playerName="Maya"
          playerColor="sky"
          playerSlot={1}
          motionReady
          onOpenSettings={() => openSettingsFrom("lobby-wait")}
        />
      )}

      {state === "play" && (
        <PlayScreen
          playerName="Maya"
          playerColor="sky"
          playerSlot={1}
          onFire={() => setLastEvent("onFire()")}
          onRecenter={() => setLastEvent("onRecenter()")}
          onOpenSettings={() => openSettingsFrom("play")}
        />
      )}

      {state === "settings" && (
        <SettingsScreen
          playerName="Maya"
          playerSlot={1}
          sensitivity={sensitivity}
          onSensitivityChange={(v) => {
            setSensitivity(v);
            setLastEvent(`onSensitivityChange(${v.toFixed(1)})`);
          }}
          deadZone={deadZone}
          onDeadZoneChange={(v) => {
            setDeadZone(v);
            setLastEvent(`onDeadZoneChange(${v})`);
          }}
          invertX={invertX}
          onInvertXChange={(v) => {
            setInvertX(v);
            setLastEvent(`onInvertXChange(${v})`);
          }}
          invertY={invertY}
          onInvertYChange={(v) => {
            setInvertY(v);
            setLastEvent(`onInvertYChange(${v})`);
          }}
          onResetDefaults={() => {
            setSensitivity(DEFAULT_SENSITIVITY);
            setDeadZone(DEFAULT_DEAD_ZONE);
            setInvertX(false);
            setInvertY(true);
            setLastEvent("onResetDefaults()");
          }}
          onDone={() => {
            setLastEvent("onDone()");
            setState(returnState);
          }}
        />
      )}

      {state.startsWith("status-") && (
        <StatusScreen
          status={
            state.replace("status-", "") as "disconnected" | "reconnecting" | "kicked"
          }
          roomCode="W7KP"
          retryAttempt={2}
          maxRetries={5}
          onReconnect={() => setLastEvent("onReconnect()")}
          onJoinAnotherRoom={() => setLastEvent("onJoinAnotherRoom()")}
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
