import { useId } from "react";
import { ControllerShell } from "./ControllerShell";
import type { PlayerColor } from "./joinUtils";
import {
  clampDeadZone,
  clampSensitivity,
  getPlayerSlotMeta,
  MAX_DEAD_ZONE,
  MAX_SENSITIVITY,
  MIN_DEAD_ZONE,
  MIN_SENSITIVITY,
  SENSITIVITY_STEP,
} from "./controllerMeta";

export type SettingsScreenProps = {
  playerName: string;
  playerColor?: PlayerColor;
  sensitivity: number;
  deadZone?: number;
  invertX?: boolean;
  invertY?: boolean;
  onSensitivityChange: (value: number) => void;
  onDeadZoneChange?: (value: number) => void;
  onInvertXChange?: (value: boolean) => void;
  onInvertYChange?: (value: boolean) => void;
  onReset?: () => void;
  onDone?: () => void;
};

type AxisSwitchProps = {
  label: string;
  checked: boolean;
  onToggle: () => void;
};

function AxisSwitch({ label, checked, onToggle }: AxisSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#232842] bg-recess px-3 py-1">
      <span className="font-sans text-xs font-bold tracking-wide text-ink uppercase">
        {label}
      </span>

      <div className="flex items-center gap-2.5">
        <span
          className={`font-mono text-[10px] font-bold uppercase ${
            checked ? "text-[#14D9B5]" : "text-muted"
          }`}
        >
          {checked ? "ON" : "OFF"}
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          onClick={onToggle}
          className="relative flex min-h-12 min-w-14 cursor-pointer items-center rounded-xl border border-[#232842] bg-bg px-1.5 transition-colors hover:border-[#14D9B5]/60"
        >
          <span
            aria-hidden="true"
            className={`flex h-7 w-5 items-center justify-center rounded-md font-mono text-[9px] font-bold transition-transform ${
              checked
                ? "translate-x-6 bg-[#14D9B5] text-[#0D1117]"
                : "translate-x-0 bg-[#7D859E] text-[#0D1117]"
            }`}
          >
            |||
          </span>
        </button>
      </div>
    </div>
  );
}

export function SettingsScreen({
  playerName,
  playerColor = "sky",
  sensitivity,
  deadZone = 8,
  invertX = false,
  invertY = true,
  onSensitivityChange,
  onDeadZoneChange,
  onInvertXChange,
  onInvertYChange,
  onReset,
  onDone,
}: SettingsScreenProps) {
  const sensId = useId();
  const deadZoneId = useId();
  const slot = getPlayerSlotMeta(playerColor);
  const displayName = (playerName.trim() || "Player").toUpperCase();

  const safeSens = clampSensitivity(sensitivity);
  const safeDeadZone = clampDeadZone(deadZone);

  const sensPercent = ((safeSens - MIN_SENSITIVITY) / (MAX_SENSITIVITY - MIN_SENSITIVITY)) * 100;
  const deadPercent = ((safeDeadZone - MIN_DEAD_ZONE) / (MAX_DEAD_ZONE - MIN_DEAD_ZONE)) * 100;

  return (
    <ControllerShell
      title="CONTROLLER SETTINGS"
      showTagline={false}
      rightSlot={
        <span className="font-mono text-[11px] font-bold tracking-widest text-muted uppercase">
          {slot.slotLabel} / {displayName}
        </span>
      }
    >
      <div className="flex h-full w-full flex-col justify-between gap-2">
        {/* Two-column Sliders & Axis Toggles */}
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 sm:gap-5">
          {/* Left: Sensitivity + Dead Zone Sliders */}
          <div className="flex flex-col gap-2 sm:border-r sm:border-[#232842] sm:pr-5">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor={sensId}
                  className="font-sans text-xs font-bold tracking-wide text-ink uppercase"
                >
                  SENSITIVITY
                </label>
                <span className="font-mono text-sm font-bold text-[#14D9B5] tabular-nums">
                  {safeSens.toFixed(1)}×
                </span>
              </div>
              <div className="relative flex min-h-12 items-center rounded-xl border border-[#232842] bg-recess px-3">
                <div className="pointer-events-none absolute inset-x-3 h-1.5 rounded-full bg-[#232842]">
                  <div
                    className="h-full rounded-full bg-[#14D9B5]"
                    style={{ width: `${sensPercent}%` }}
                  />
                </div>
                <input
                  id={sensId}
                  type="range"
                  min={MIN_SENSITIVITY}
                  max={MAX_SENSITIVITY}
                  step={SENSITIVITY_STEP}
                  value={safeSens}
                  onChange={(e) => onSensitivityChange(clampSensitivity(Number(e.target.value)))}
                  aria-label="Sensitivity"
                  className="relative z-10 h-10 w-full cursor-pointer appearance-none bg-transparent accent-[#14D9B5]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor={deadZoneId}
                  className="font-sans text-xs font-bold tracking-wide text-ink uppercase"
                >
                  DEAD ZONE
                </label>
                <span className="font-mono text-sm font-bold text-[#14D9B5] tabular-nums">
                  {safeDeadZone}°
                </span>
              </div>
              <div className="relative flex min-h-12 items-center rounded-xl border border-[#232842] bg-recess px-3">
                <div className="pointer-events-none absolute inset-x-3 h-1.5 rounded-full bg-[#232842]">
                  <div
                    className="h-full rounded-full bg-[#14D9B5]"
                    style={{ width: `${deadPercent}%` }}
                  />
                </div>
                <input
                  id={deadZoneId}
                  type="range"
                  min={MIN_DEAD_ZONE}
                  max={MAX_DEAD_ZONE}
                  step={1}
                  value={safeDeadZone}
                  onChange={(e) => onDeadZoneChange?.(clampDeadZone(Number(e.target.value)))}
                  aria-label="Dead Zone"
                  className="relative z-10 h-10 w-full cursor-pointer appearance-none bg-transparent accent-[#14D9B5]"
                />
              </div>
            </div>
          </div>

          {/* Right: Axis Direction Toggles */}
          <div className="flex flex-col gap-2">
            <span className="font-sans text-xs font-bold tracking-wider text-muted uppercase">
              AXIS DIRECTION
            </span>
            <AxisSwitch
              label="INVERT X"
              checked={invertX}
              onToggle={() => onInvertXChange?.(!invertX)}
            />
            <AxisSwitch
              label="INVERT Y"
              checked={invertY}
              onToggle={() => onInvertYChange?.(!invertY)}
            />
          </div>
        </div>

        {/* Bottom Action Row (>= 48px touch targets) */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#232842] pt-2 sm:gap-5">
          <button
            type="button"
            onClick={onReset}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-[#232842] bg-recess px-4 font-sans text-xs font-bold tracking-wider text-ink uppercase transition-colors hover:border-[#7C8CFF] hover:text-white active:scale-[0.98] sm:text-sm"
          >
            RESET DEFAULTS
          </button>

          <button
            type="button"
            onClick={onDone}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-4 font-sans text-xs font-bold tracking-wider text-white uppercase shadow-lg transition-opacity hover:opacity-95 active:scale-[0.98] sm:text-sm"
          >
            DONE
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
