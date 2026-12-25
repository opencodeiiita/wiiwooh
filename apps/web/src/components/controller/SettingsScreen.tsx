import { ControllerShell } from "./ControllerShell";

export const DEFAULT_SENSITIVITY = 1.4;
export const DEFAULT_DEAD_ZONE = 8;

export type SettingsScreenProps = {
  playerName: string;
  playerSlot?: number;
  sensitivity: number;
  onSensitivityChange: (value: number) => void;
  deadZone?: number;
  onDeadZoneChange?: (value: number) => void;
  invertX?: boolean;
  onInvertXChange?: (value: boolean) => void;
  invertY?: boolean;
  onInvertYChange?: (value: boolean) => void;
  onResetDefaults?: () => void;
  onDone?: () => void;
};

export function SettingsScreen({
  playerName,
  playerSlot = 1,
  sensitivity,
  onSensitivityChange,
  deadZone = DEFAULT_DEAD_ZONE,
  onDeadZoneChange,
  invertX = false,
  onInvertXChange,
  invertY = true,
  onInvertYChange,
  onResetDefaults,
  onDone,
}: SettingsScreenProps) {
  const sensPct = Math.max(0, Math.min(100, ((sensitivity - 0.5) / 2.0) * 100));
  const deadPct = Math.max(0, Math.min(100, (deadZone / 20) * 100));

  return (
    <ControllerShell
      title="CONTROLLER SETTINGS"
      showTagline={false}
      headerRight={
        <span
          className="text-[11px] font-bold tracking-widest text-[#7D859E] uppercase"
          style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
        >
          PLAYER 0{playerSlot} / {playerName.toUpperCase()}
        </span>
      }
    >
      <div className="flex h-full w-full flex-col justify-between gap-2.5">
        {/* Top Controls Grid */}
        <div className="grid grid-cols-2 items-start gap-4 sm:gap-6">
          {/* Left Column: Sliders */}
          <div className="flex flex-col gap-3 sm:border-r sm:border-[#232842] sm:pr-5">
            {/* Sensitivity Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sensitivity-slider"
                  className="text-xs font-bold tracking-wider text-white uppercase"
                >
                  SENSITIVITY
                </label>
                <span
                  className="text-sm font-bold text-[#14D9B5]"
                  style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                >
                  {sensitivity.toFixed(1)}×
                </span>
              </div>
              <div className="rounded-lg border border-[#232842] bg-[#121526] px-2.5 py-2">
                <input
                  id="sensitivity-slider"
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.1}
                  value={sensitivity}
                  onChange={(e) => onSensitivityChange(Number(e.target.value))}
                  aria-label="Sensitivity"
                  className="wiiwooh-slider"
                  style={{
                    background: `linear-gradient(to right, #14D9B5 ${sensPct}%, #232842 ${sensPct}%)`,
                  }}
                />
              </div>
            </div>

            {/* Dead Zone Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="deadzone-slider"
                  className="text-xs font-bold tracking-wider text-white uppercase"
                >
                  DEAD ZONE
                </label>
                <span
                  className="text-sm font-bold text-[#14D9B5]"
                  style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                >
                  {deadZone}°
                </span>
              </div>
              <div className="rounded-lg border border-[#232842] bg-[#121526] px-2.5 py-2">
                <input
                  id="deadzone-slider"
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={deadZone}
                  onChange={(e) => onDeadZoneChange?.(Number(e.target.value))}
                  aria-label="Dead Zone"
                  className="wiiwooh-slider"
                  style={{
                    background: `linear-gradient(to right, #14D9B5 ${deadPct}%, #232842 ${deadPct}%)`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Axis Direction Toggles */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold tracking-wider text-[#7D859E] uppercase">
              AXIS DIRECTION
            </span>

            {/* Invert X */}
            <div className="flex items-center justify-between rounded-xl border border-[#232842] bg-[#121526] px-3 py-1.5">
              <span className="text-xs font-bold tracking-wider text-white uppercase">
                INVERT X
              </span>
              <div className="flex items-center gap-2.5">
                <span
                  className={`text-[11px] font-bold uppercase ${
                    invertX ? "text-[#14D9B5]" : "text-[#7D859E]"
                  }`}
                  style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                >
                  {invertX ? "ON" : "OFF"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={invertX}
                  aria-label="Invert X axis"
                  onClick={() => onInvertXChange?.(!invertX)}
                  className="flex min-h-12 min-w-16 items-center rounded-lg border border-[#232842] bg-[#0D1117] p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5]"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-[10px] font-bold transition-transform ${
                      invertX
                        ? "translate-x-7 bg-[#14D9B5] text-[#0D1117]"
                        : "translate-x-0 bg-[#7D859E] text-[#0D1117]"
                    }`}
                  >
                    III
                  </span>
                </button>
              </div>
            </div>

            {/* Invert Y */}
            <div className="flex items-center justify-between rounded-xl border border-[#232842] bg-[#121526] px-3 py-1.5">
              <span className="text-xs font-bold tracking-wider text-white uppercase">
                INVERT Y
              </span>
              <div className="flex items-center gap-2.5">
                <span
                  className={`text-[11px] font-bold uppercase ${
                    invertY ? "text-[#14D9B5]" : "text-[#7D859E]"
                  }`}
                  style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
                >
                  {invertY ? "ON" : "OFF"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={invertY}
                  aria-label="Invert Y axis"
                  onClick={() => onInvertYChange?.(!invertY)}
                  className="flex min-h-12 min-w-16 items-center rounded-lg border border-[#232842] bg-[#0D1117] p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5]"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-md text-[10px] font-bold transition-transform ${
                      invertY
                        ? "translate-x-7 bg-[#14D9B5] text-[#0D1117]"
                        : "translate-x-0 bg-[#7D859E] text-[#0D1117]"
                    }`}
                  >
                    III
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="grid grid-cols-2 gap-3 border-t border-[#232842] pt-2.5 sm:gap-5">
          <button
            type="button"
            onClick={onResetDefaults}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="min-h-12 rounded-xl border border-[#232842] bg-[#121526] px-4 py-2 text-xs font-bold tracking-wider text-white uppercase transition hover:border-[#3A4169] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14D9B5] sm:text-sm"
          >
            RESET DEFAULTS
          </button>
          <button
            type="button"
            onClick={onDone}
            style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
            className="min-h-12 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] px-4 py-2 text-xs font-bold tracking-wider text-white uppercase shadow-lg transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-sm"
          >
            DONE
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
