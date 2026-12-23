import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { EVENTS, POINTER_HZ, type Ack, type RoomStatePayload } from "@wiiwooh/shared";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { JoinScreen, type PlayerColor } from "../components/controller/JoinScreen";
import { MotionPermissionScreen, type MotionPermissionStatus } from "../components/controller/MotionPermissionScreen";
import { RotateOverlay } from "../components/controller/RotateOverlay";
import { aimFrom, toPointer, type Aim } from "../controller/tempTilt";

type Step = "join" | "permission" | "calibrate" | "play";
type JoinInfo = { roomCode: string; name: string; color: PlayerColor };
type JoinAck = Ack<{ playerId: string; token: string }>;
type Permissive = { requestPermission?: () => Promise<string> };

const tokenKey = (code: string) => `wiiwooh:playerToken:${code}`;
const isPortrait = () => matchMedia("(orientation: portrait)").matches;

export default function ControllerPage() {
  const [step, setStep] = useState<Step>("join");
  const [permission, setPermission] = useState<MotionPermissionStatus>("not-asked");
  const [calibrated, setCalibrated] = useState(false);
  const [phase, setPhase] = useState<RoomStatePayload["state"]>("lobby");
  const [error, setError] = useState<string | null>(null);

  const socket = useRef<Socket | null>(null);
  const info = useRef<JoinInfo | null>(null);
  const ready = useRef(false);
  const phaseRef = useRef(phase);
  const aim = useRef<Aim | null>(null);
  const neutral = useRef<Aim | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const lastSent = useRef(0);
  const seq = useRef(0);

  const sendStatus = useCallback(() => {
    socket.current?.emit(EVENTS.playerStatus, { motionReady: ready.current, portrait: isPortrait() });
  }, []);

  const join = useCallback(() => {
    const s = socket.current, j = info.current;
    if (!s || !j) return;
    const token = localStorage.getItem(tokenKey(j.roomCode)) ?? undefined;
    s.emit(EVENTS.playerJoin, { ...j, ...(token && { token }) }, (res: JoinAck) => {
      if (!res.ok) {
        info.current = null;
        setError(res.error);
        setStep("join");
        return;
      }
      localStorage.setItem(tokenKey(j.roomCode), res.token);
      setError(null);
      setStep((cur) => (cur === "join" ? "permission" : cur));
      sendStatus();
    });
  }, [sendStatus]);

  useEffect(() => {
    const s = io();
    socket.current = s;
    s.on("connect", join); // also rejoins after an automatic reconnect
    s.on("disconnect", () => setError("Connection lost, reconnecting…"));
    s.on(EVENTS.roomState, (r: RoomStatePayload) => {
      phaseRef.current = r.state;
      setPhase(r.state);
    });
    s.on(EVENTS.error, (e: { code: string; message: string }) => {
      setError(e.message);
      if (e.code === "kicked" || e.code === "room_closed") {
        info.current = null;
        setStep("join");
      }
    });
    const media = matchMedia("(orientation: portrait)");
    media.addEventListener("change", sendStatus);
    return () => {
      media.removeEventListener("change", sendStatus);
      s.disconnect();
    };
  }, [join, sendStatus]);

  useEffect(() => {
    if (permission !== "granted") return;
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null || e.gamma === null) return;
      aim.current = aimFrom(e.alpha, e.beta, e.gamma);
      if (!neutral.current) return;
      pointer.current = toPointer(aim.current, neutral.current);
      const now = performance.now();
      if (phaseRef.current !== "playing" || now - lastSent.current < 1000 / POINTER_HZ) return;
      lastSent.current = now;
      socket.current?.emit(EVENTS.inputPointer, pointer.current);
    };
    addEventListener("deviceorientation", onOrientation);
    return () => removeEventListener("deviceorientation", onOrientation);
  }, [permission]);

  const enableMotion = async () => {
    const O = window.DeviceOrientationEvent as unknown as Permissive | undefined;
    const M = window.DeviceMotionEvent as unknown as Permissive | undefined;
    if (!window.isSecureContext) return setPermission("unavailable");
    if (!O) return setPermission("unsupported");
    try {
      // both requests must start inside the tap (iOS)
      const results = await Promise.all([O.requestPermission?.() ?? "granted", M?.requestPermission?.() ?? "granted"]);
      setPermission(results.every((r) => r === "granted") ? "granted" : "denied");
    } catch {
      setPermission("unavailable");
    }
  };

  const calibrate = () => {
    if (!aim.current) return setError("No sensor data yet. Move the phone and try again.");
    neutral.current = aim.current;
    setError(null);
    setCalibrated(true);
  };

  const enterLobby = () => {
    ready.current = true;
    sendStatus();
    setStep("play");
    navigator.wakeLock?.request("screen").catch(() => {});
  };

  const recenter = () => {
    neutral.current = aim.current;
  };

  const fire = () => {
    socket.current?.emit(EVENTS.inputAction, { kind: "fire", seq: seq.current++, ...pointer.current });
  };

  const initialCode = new URLSearchParams(location.search).get("room") ?? "";

  return (
    <>
      {step === "join" && (
        <JoinScreen
          initialRoomCode={initialCode}
          onJoin={(j) => {
            info.current = j;
            if (socket.current?.connected) join();
          }}
        />
      )}
      {step === "permission" && (
        <MotionPermissionScreen
          status={permission}
          onEnableMotion={enableMotion}
          onRetry={enableMotion}
          onContinue={() => setStep("calibrate")}
        />
      )}
      {step === "calibrate" && (
        <CalibrateScreen status={calibrated ? "success" : "waiting"} onCalibrate={calibrate} onContinue={enterLobby} />
      )}
      {step === "play" && (
        <main className="flex h-dvh items-center justify-center gap-6 bg-[#0D1117] p-4 text-white">
          <button className="h-32 w-40 rounded-2xl border border-[#232842] text-xl font-bold" onClick={recenter}>
            Recenter
          </button>
          <p className="text-center text-[#7D859E]">{phase === "playing" ? "Aim at the screen" : "Waiting for the host"}</p>
          <button
            className="h-32 w-40 rounded-2xl bg-[#5B4BFF] text-xl font-bold disabled:opacity-40"
            disabled={phase !== "playing"}
            onClick={fire}
          >
            Fire
          </button>
        </main>
      )}
      {error && <p className="fixed inset-x-0 top-1 z-40 text-center text-sm text-[#F59E0B]">{error}</p>}
      <RotateOverlay />
    </>
  );
}
