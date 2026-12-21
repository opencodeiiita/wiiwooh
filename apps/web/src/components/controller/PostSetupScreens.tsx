import { ControllerShell } from "./ControllerShell";

const panel = "rounded-xl border-2 border-[#232842] bg-recess";
const button =
  "min-h-12 min-w-12 rounded-xl border-2 border-[#232842] px-3 font-sans text-sm font-bold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const primary = button + " bg-[#6657ff] text-white hover:bg-[#5546ed]";
const secondary = button + " bg-surface text-ink hover:border-accent";

type Player = { name: string; color: string; slot: number };

function Slots({ player }: { player: Player }) {
  return (
    <div
      aria-label={"Player " + player.slot + " of 4"}
      className="flex gap-2 rounded-md border border-[#232842] bg-bg p-2"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <span
          key={index}
          className="size-3 rounded-full border border-[#232842]"
          style={{ backgroundColor: index + 1 === player.slot ? player.color : undefined }}
        />
      ))}
    </div>
  );
}

function SettingsButton({ onSettings }: { onSettings: () => void }) {
  return (
    <button
      type="button"
      className={secondary}
      aria-label="Controller settings"
      onClick={onSettings}
    >
      <span aria-hidden="true" className="text-xl">
        ⚙
      </span>
    </button>
  );
}

export function LobbyWaitScreen({
  player,
  roomCode,
  motionReady,
  onSettings,
}: {
  player: Player;
  roomCode: string;
  motionReady: boolean;
  onSettings: () => void;
}) {
  return (
    <ControllerShell title="Room linked" step="04" showTagline={false}>
      <div className="grid h-full w-full grid-cols-[minmax(115px,1fr)_2fr] items-stretch gap-3">
        <section className={panel + " flex flex-col items-center justify-center gap-3 p-2"}>
          <div
            className="grid size-16 place-items-center rounded-full text-3xl font-bold text-bg"
            style={{ backgroundColor: player.color }}
          >
            {player.name.charAt(0).toUpperCase()}
          </div>
          <Slots player={player} />
          <span className="font-mono text-xs font-bold" style={{ color: player.color }}>
            PLAYER {String(player.slot).padStart(2, "0")}
          </span>
        </section>
        <section className="flex min-w-0 flex-col justify-center gap-2">
          <div className="flex items-center gap-2">
            <span
              className={
                panel +
                " flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-xs text-muted"
              }
            >
              ROOM{" "}
              <strong className="font-mono text-lg tracking-widest text-ink">{roomCode}</strong>
            </span>
            <SettingsButton onSettings={onSettings} />
          </div>
          <p
            className="font-mono text-xs font-bold"
            style={{ color: motionReady ? "#14d9b5" : "#f59e0b" }}
          >
            {motionReady ? "● MOTION READY" : "● MOTION NOT READY"}
          </p>
          <h2 className="truncate font-sans text-3xl font-bold uppercase text-ink sm:text-4xl">
            {player.name}
          </h2>
          <p className="font-sans text-xl font-bold uppercase leading-snug text-ink">
            You're in —<br />
            waiting for host
          </p>
        </section>
      </div>
    </ControllerShell>
  );
}

export function PlayScreen({
  player,
  onFire,
  onRecenter,
  onSettings,
}: {
  player: Player;
  onFire: () => void;
  onRecenter: () => void;
  onSettings: () => void;
}) {
  return (
    <ControllerShell title="Play" step="05" showTagline={false}>
      <div className="flex h-full w-full flex-col gap-2">
        <header className="flex shrink-0 items-center justify-center gap-3">
          <Slots player={player} />
          <span className="min-w-0 truncate font-sans text-lg font-bold">{player.name}</span>
          <div className="ml-auto">
            <SettingsButton onSettings={onSettings} />
          </div>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_70px_1.25fr] gap-3">
          <section className={panel + " grid place-items-center p-3"}>
            <button
              type="button"
              className={secondary + " rounded-full border-[#14d9b5] text-[#14d9b5]"}
              onClick={onRecenter}
            >
              Recenter
            </button>
          </section>
          <div
            aria-hidden="true"
            className={panel + " flex flex-col items-center justify-center gap-2"}
          >
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index} className="h-0.5 w-9 bg-[#232842]" />
            ))}
          </div>
          <section className={panel + " flex min-h-0 items-center justify-center p-2"}>
            <button
              type="button"
              className="aspect-square h-full max-h-40 min-h-12 min-w-12 rounded-full border-4 border-[#14d9b5] font-sans text-2xl font-bold uppercase text-bg shadow-[0_5px_0_#0b7269] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              style={{ backgroundColor: player.color }}
              onClick={onFire}
            >
              Fire
            </button>
          </section>
        </div>
      </div>
    </ControllerShell>
  );
}

export type ControllerSettings = {
  sensitivity: number;
  deadZone: number;
  invertX: boolean;
  invertY: boolean;
};
export const DEFAULT_CONTROLLER_SETTINGS: ControllerSettings = {
  sensitivity: 1,
  deadZone: 5,
  invertX: false,
  invertY: false,
};

function Slider({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block font-sans text-sm font-bold uppercase">
      <span className="flex justify-between gap-2">
        {label}
        <output className="font-mono text-[#14d9b5]">
          {value.toFixed(step < 1 ? 1 : 0)}
          {suffix}
        </output>
      </span>
      <input
        type="range"
        className="h-12 w-full accent-[#14d9b5]"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </label>
  );
}

function Toggle({
  label,
  active,
  onChange,
}: {
  label: string;
  active: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={() => onChange(!active)}
      className={secondary + " flex w-full items-center justify-between gap-3"}
    >
      <span>{label}</span>
      <span className={active ? "text-[#14d9b5]" : "text-muted"}>{active ? "ON" : "OFF"}</span>
    </button>
  );
}

export function SettingsScreen({
  settings,
  onChange,
  onReset,
  onDone,
}: {
  settings: ControllerSettings;
  onChange: (settings: ControllerSettings) => void;
  onReset: () => void;
  onDone: () => void;
}) {
  return (
    <ControllerShell title="Controller settings" step="07" showTagline={false}>
      <div className="flex h-full w-full flex-col justify-center gap-2">
        <div className="grid grid-cols-2 gap-4">
          <section className="border-r border-[#232842] pr-3">
            <Slider
              label="Sensitivity"
              value={settings.sensitivity}
              min={0.5}
              max={2}
              step={0.1}
              suffix="×"
              onChange={(sensitivity) => onChange({ ...settings, sensitivity })}
            />
            <Slider
              label="Dead zone"
              value={settings.deadZone}
              min={0}
              max={20}
              step={1}
              suffix="°"
              onChange={(deadZone) => onChange({ ...settings, deadZone })}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="font-sans text-sm font-bold uppercase text-muted">Axis direction</h2>
            <Toggle
              label="Invert X"
              active={settings.invertX}
              onChange={(invertX) => onChange({ ...settings, invertX })}
            />
            <Toggle
              label="Invert Y"
              active={settings.invertY}
              onChange={(invertY) => onChange({ ...settings, invertY })}
            />
          </section>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t-2 border-[#232842] pt-2">
          <button type="button" className={secondary} onClick={onReset}>
            Reset defaults
          </button>
          <button type="button" className={primary} onClick={onDone}>
            Done
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}

export type ConnectionStatus = "disconnected" | "reconnecting" | "kicked";
const statusCopy = {
  disconnected: {
    badge: "Room link off",
    title: "Connection lost",
    message: "stopped responding. Check your Wi-Fi before reconnecting.",
    symbol: "×",
    color: "#f04a4a",
  },
  reconnecting: {
    badge: "Link retry",
    title: "Reconnecting…",
    message: "is reconnecting. Keep this screen open.",
    symbol: "↻",
    color: "#7c8cff",
  },
  kicked: {
    badge: "Removed by host",
    title: "You were removed",
    message: "has removed you. Use a different room code to play again.",
    symbol: "⊘",
    color: "#f04a4a",
  },
};

export function ConnectionStatusScreen({
  status,
  roomCode,
  retryAttempt,
  retryLimit,
  onReconnect,
  onJoinAnother,
}: {
  status: ConnectionStatus;
  roomCode: string;
  retryAttempt: number;
  retryLimit: number;
  onReconnect: () => void;
  onJoinAnother: () => void;
}) {
  const copy = statusCopy[status];
  return (
    <ControllerShell title="Connection status" step="08" showTagline={false}>
      <div className="grid h-full w-full grid-cols-[1fr_2.4fr] gap-3">
        <div className={panel + " grid place-items-center"}>
          <div
            aria-hidden="true"
            className="grid size-20 place-items-center rounded-full border-2 text-5xl font-bold"
            style={{ color: copy.color, borderColor: copy.color }}
          >
            {copy.symbol}
          </div>
        </div>
        <section className="flex min-w-0 flex-col justify-center gap-2">
          <div
            role="status"
            className={panel + " self-start px-2 py-1 font-mono text-xs font-bold uppercase"}
          >
            <span style={{ color: copy.color }}>● </span>
            {status === "reconnecting" ? "Retry " + retryAttempt + " / " + retryLimit : copy.badge}
          </div>
          <h2 className="font-sans text-2xl font-bold uppercase sm:text-3xl">{copy.title}</h2>
          <p className="text-sm font-semibold text-muted">
            Room {roomCode} {copy.message}
          </p>
          <div className="mt-2 flex gap-2">
            {status === "disconnected" && (
              <button type="button" onClick={onReconnect} className={primary + " flex-1"}>
                Reconnect
              </button>
            )}
            <button
              type="button"
              onClick={onJoinAnother}
              className={(status === "disconnected" ? secondary : primary) + " flex-1"}
            >
              Join another room
            </button>
          </div>
        </section>
      </div>
    </ControllerShell>
  );
}
