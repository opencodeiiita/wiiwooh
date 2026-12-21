import { useState } from "react";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { ConnectionStatusScreen } from "../components/controller/ConnectionStatusScreen";
import {
  DEFAULT_DEAD_ZONE,
  DEFAULT_SENSITIVITY,
} from "../components/controller/controllerMeta";
import { JoinScreen } from "../components/controller/JoinScreen";
import { LobbyWaitScreen } from "../components/controller/LobbyWaitScreen";
import { MotionPermissionScreen } from "../components/controller/MotionPermissionScreen";
import { PlayScreen } from "../components/controller/PlayScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";
import { SettingsScreen } from "../components/controller/SettingsScreen";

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
  { id: "status-disconnected", label: "Status: Lost" },
  { id: "status-reconnecting", label: "Status: Retry" },
  { id: "status-kicked", label: "Status: Kicked" },
  { id: "rotate", label: "Rotate" },
];

const VALID_STATES = new Set<string>(STATES.map((item) => item.id));

function readInitialDevState(): DevState {
  if (typeof window === "undefined") return "join";
  const param = new URLSearchParams(window.location.search).get("state");
  return param && VALID_STATES.has(param) ? (param as DevState) : "join";
}

function readInitialBarOpen(): boolean {
  if (typeof window === "undefined") return true;
  return new URLSearchParams(window.location.search).get("bar") !== "0";
}

export default function DevControllerPage() {
  const [state, setState] = useState<DevState>(readInitialDevState);
  const [returnState, setReturnState] = useState<DevState>("play");
  const [barOpen, setBarOpen] = useState<boolean>(readInitialBarOpen);
  const [lastEvent, setLastEvent] = useState<string>("none");

  const [sensitivity, setSensitivity] = useState<number>(1.4);
  const [deadZone, setDeadZone] = useState<number>(DEFAULT_DEAD_ZONE);
  const [invertX, setInvertX] = useState<boolean>(false);
  const [invertY, setInvertY] = useState<boolean>(true);

  const openSettingsFrom = (source: DevState) => {
    setReturnState(source);
    setState("settings");
    setLastEvent(`onOpenSettings(from=${source})`);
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
          status={
            state.replace("permission-", "") as
              | "not-asked"
              | "granted"
              | "denied"
              | "unsupported"
              | "unavailable"
          }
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
          motionReady
          onOpenSettings={() => openSettingsFrom("lobby-wait")}
        />
      )}

      {state === "play" && (
        <PlayScreen
          playerName="Maya"
          playerColor="sky"
          onFire={() => setLastEvent("onFire()")}
          onRecenter={() => setLastEvent("onRecenter()")}
          onOpenSettings={() => openSettingsFrom("play")}
        />
      )}

      {state === "settings" && (
        <SettingsScreen
          playerName="Maya"
          playerColor="sky"
          sensitivity={sensitivity}
          deadZone={deadZone}
          invertX={invertX}
          invertY={invertY}
          onSensitivityChange={(val) => {
            setSensitivity(val);
            setLastEvent(`onSensitivityChange(${val.toFixed(1)})`);
          }}
          onDeadZoneChange={(val) => {
            setDeadZone(val);
            setLastEvent(`onDeadZoneChange(${val})`);
          }}
          onInvertXChange={(val) => {
            setInvertX(val);
            setLastEvent(`onInvertXChange(${val})`);
          }}
          onInvertYChange={(val) => {
            setInvertY(val);
            setLastEvent(`onInvertYChange(${val})`);
          }}
          onReset={() => {
            setSensitivity(DEFAULT_SENSITIVITY);
            setDeadZone(DEFAULT_DEAD_ZONE);
            setInvertX(false);
            setInvertY(false);
            setLastEvent("onReset()");
          }}
          onDone={() => {
            setLastEvent("onDone()");
            setState(returnState);
          }}
        />
      )}

      {state === "status-disconnected" && (
        <ConnectionStatusScreen
          status="disconnected"
          roomCode="W7KP"
          onReconnect={() => setLastEvent("onReconnect()")}
          onJoinAnotherRoom={() => setLastEvent("onJoinAnotherRoom()")}
        />
      )}

      {state === "status-reconnecting" && (
        <ConnectionStatusScreen
          status="reconnecting"
          roomCode="W7KP"
          retryCount={2}
          maxRetries={5}
          onJoinAnotherRoom={() => setLastEvent("onJoinAnotherRoom()")}
        />
      )}

      {state === "status-kicked" && (
        <ConnectionStatusScreen
          status="kicked"
          roomCode="W7KP"
          onJoinAnotherRoom={() => setLastEvent("onJoinAnotherRoom()")}
        />
      )}

      <RotateOverlay forceShow={state === "rotate"} />

      {/* Compact Collapsible Dev State Switcher */}
      {barOpen ? (
        <div className="fixed bottom-1.5 left-1/2 z-[60] flex max-w-[96vw] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-xl border border-[#232842] bg-[#0a0d14]/90 px-2 py-1 backdrop-blur">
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
          <button
            type="button"
            onClick={() => setBarOpen(false)}
            className="rounded-lg border border-[#232842] bg-recess px-2 py-1 font-mono text-[10px] font-bold text-muted hover:text-ink"
          >
            Hide
          </button>
          <span className="ml-1 hidden font-mono text-[10px] text-[#14D9B5] md:inline">
            {lastEvent}
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setBarOpen(true)}
          className="fixed bottom-1.5 left-2 z-[60] rounded-lg border border-[#232842] bg-[#0a0d14]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-muted backdrop-blur hover:text-ink"
        >
          Dev: {state}
        </button>
      )}
    </div>
  );
}
