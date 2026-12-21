import { useState } from "react";
import { JoinScreen } from "../components/controller/JoinScreen";
import { MotionPermissionScreen } from "../components/controller/MotionPermissionScreen";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";
import {
  LobbyWaitScreen,
  PlayScreen,
  SettingsScreen,
  ConnectionStatusScreen,
  DEFAULT_CONTROLLER_SETTINGS,
} from "../components/controller/PostSetupScreens";

const STATES = [
  ["join", "Join"],
  ["permission-not-asked", "Perm: Ask"],
  ["permission-granted", "Perm: Granted"],
  ["permission-denied", "Perm: Denied"],
  ["permission-unsupported", "Perm: Unsup"],
  ["permission-unavailable", "Perm: Unavail"],
  ["calibrate-waiting", "Cal: Wait"],
  ["calibrate-success", "Cal: OK"],
  ["rotate", "Rotate"],
  ["lobby", "Lobby wait"],
  ["play", "Play"],
  ["settings", "Settings"],
  ["disconnected", "Disconnected"],
  ["reconnecting", "Reconnecting"],
  ["kicked", "Kicked"],
] as const;
type DevState = (typeof STATES)[number][0];

export default function DevControllerPage() {
  const [state, setState] = useState<DevState>("join");
  const [lastEvent, setLastEvent] = useState("none");
  const [settings, setSettings] = useState(DEFAULT_CONTROLLER_SETTINGS);
  const [returnState, setReturnState] = useState<"lobby" | "play">("play");
  const player = { name: "Maya", color: "#35b8e8", slot: 1 };
  const goToSettings = (from: "lobby" | "play") => {
    setReturnState(from);
    setState("settings");
    setLastEvent("onSettings()");
  };
  const postSetup = [
    "lobby",
    "play",
    "settings",
    "disconnected",
    "reconnecting",
    "kicked",
  ].includes(state);
  return (
    <div className="relative">
      {state === "join" && (
        <JoinScreen
          initialRoomCode="W7KP"
          takenColors={["orange"]}
          onJoin={(payload) =>
            setLastEvent(
              "onJoin(" + payload.roomCode + ", " + payload.name + ", " + payload.color + ")",
            )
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
      <RotateOverlay forceShow={state === "rotate"} />
      {postSetup && (
        <div className="h-[calc(100dvh-60px)] [&>div]:h-full">
          {state === "lobby" && (
            <LobbyWaitScreen
              player={player}
              roomCode="W7KP"
              motionReady
              onSettings={() => goToSettings("lobby")}
            />
          )}
          {state === "play" && (
            <PlayScreen
              player={player}
              onFire={() => setLastEvent("onFire()")}
              onRecenter={() => setLastEvent("onRecenter()")}
              onSettings={() => goToSettings("play")}
            />
          )}
          {state === "settings" && (
            <SettingsScreen
              settings={settings}
              onChange={(value) => {
                setSettings(value);
                setLastEvent("onSettingsChange(" + value.sensitivity + ")");
              }}
              onReset={() => {
                setSettings(DEFAULT_CONTROLLER_SETTINGS);
                setLastEvent("onReset()");
              }}
              onDone={() => {
                setState(returnState);
                setLastEvent("onDone()");
              }}
            />
          )}
          {(state === "disconnected" || state === "reconnecting" || state === "kicked") && (
            <ConnectionStatusScreen
              status={state}
              roomCode="W7KP"
              retryAttempt={2}
              retryLimit={5}
              onReconnect={() => {
                setState("reconnecting");
                setLastEvent("onReconnect()");
              }}
              onJoinAnother={() => {
                setState("join");
                setLastEvent("onJoinAnother()");
              }}
            />
          )}
        </div>
      )}
      <div className="fixed bottom-1 left-1/2 z-[60] flex w-max max-w-[96vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-[#232842] bg-bg px-2 py-1">
        <label className="flex items-center gap-2 font-mono text-xs text-muted">
          Dev state
          <select
            aria-label="Dev state"
            value={state}
            onChange={(event) => setState(event.target.value as DevState)}
            className="min-h-12 rounded-lg bg-surface px-2 text-ink"
          >
            {STATES.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <output aria-live="polite" className="max-w-44 truncate font-mono text-xs text-[#14d9b5]">
          {lastEvent}
        </output>
      </div>
    </div>
  );
}
