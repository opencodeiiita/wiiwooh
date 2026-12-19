import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { PlayerColor } from "../theme/playerColors";
import {
  CalibrateScreen,
  JoinScreen,
  MotionPermissionScreen,
  RotateOverlay,
  type JoinPayload,
} from "../components/controller";

type DevState =
  | "join"
  | "motion-not-asked"
  | "motion-granted"
  | "motion-denied"
  | "motion-unsupported"
  | "motion-unavailable"
  | "calibrate-waiting"
  | "calibrate-success"
  | "rotate";

const DEV_STATES: { id: DevState; label: string }[] = [
  { id: "join", label: "Join" },
  { id: "motion-not-asked", label: "Motion: Not Asked" },
  { id: "motion-granted", label: "Motion: Granted" },
  { id: "motion-denied", label: "Motion: Denied" },
  { id: "motion-unsupported", label: "Motion: Unsupported" },
  { id: "motion-unavailable", label: "Motion: Unavailable" },
  { id: "calibrate-waiting", label: "Calibrate: Waiting" },
  { id: "calibrate-success", label: "Calibrate: Success" },
  { id: "rotate", label: "Rotate Overlay" },
];

const VALID_STATE_IDS = new Set<string>(DEV_STATES.map((s) => s.id));

export default function DevControllerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get("state");
  const hideControls = searchParams.get("controls") === "0";

  const [activeState, setActiveState] = useState<DevState>(
    initialParam && VALID_STATE_IDS.has(initialParam) ? (initialParam as DevState) : "join",
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const [withTakenColors, setWithTakenColors] = useState(true);
  const [lastEvent, setLastEvent] = useState<string>("No callback fired yet");

  const selectState = (next: DevState) => {
    setActiveState(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("state", next);
    setSearchParams(nextParams, { replace: true });
  };

  const takenColors: PlayerColor[] = withTakenColors ? ["orange", "pink"] : [];

  const handleJoin = (payload: JoinPayload) => {
    setLastEvent(`onJoin(${payload.roomCode}, ${payload.name}, ${payload.color})`);
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-bg">
      {activeState === "join" && (
        <JoinScreen
          key={withTakenColors ? "taken" : "free"}
          initialRoomCode="WPKM"
          takenColors={takenColors}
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

      <RotateOverlay forceVisible={activeState === "rotate"} />

      {!hideControls && (
        <aside className="fixed bottom-2.5 right-2.5 z-[60] flex flex-col items-end gap-1.5">
          {panelOpen && (
            <div className="max-h-[calc(100dvh-76px)] w-[320px] max-w-[92vw] overflow-y-auto rounded-xl border border-white/15 bg-surface/95 p-3 shadow-2xl backdrop-blur">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent">
                  Dev Controller States
                </span>
                <label className="flex min-h-[48px] min-w-[48px] cursor-pointer items-center gap-1.5 px-1 font-mono text-[10px] text-muted">
                  <input
                    type="checkbox"
                    checked={withTakenColors}
                    onChange={(e) => setWithTakenColors(e.target.checked)}
                    className="h-4 w-4 accent-accent"
                  />
                  Taken colours
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {DEV_STATES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectState(s.id)}
                    className={`min-h-[48px] min-w-[48px] cursor-pointer rounded-lg border px-2.5 py-2 text-left font-mono text-[11px] font-semibold transition ${
                      activeState === s.id
                        ? "border-accent bg-accent/25 text-ink"
                        : "border-white/10 bg-bg/80 text-muted hover:text-ink"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="mt-2 truncate rounded-md bg-bg px-2 py-1.5 font-mono text-[10px] text-accent">
                {lastEvent}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className="min-h-[48px] min-w-[48px] cursor-pointer rounded-full border border-accent/60 bg-surface/95 px-3.5 font-mono text-xs font-bold uppercase tracking-wider text-ink shadow-lg backdrop-blur hover:bg-pill"
          >
            {panelOpen ? "Close" : "Dev States"}
          </button>
        </aside>
      )}
    </div>
  );
}
