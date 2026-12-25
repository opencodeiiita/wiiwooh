import { ControllerShell } from "./ControllerShell";

type SettingsScreenProps = {
  playerSlot: 1 | 2 | 3 | 4;
  sensitivity: number;
  deadZone: number;
  invertX: boolean;
  invertY: boolean;
  onSensitivityChange: (value: number) => void;
  onDeadZoneChange: (value: number) => void;
  onInvertXChange: (value: boolean) => void;
  onInvertYChange: (value: boolean) => void;
  onReset: () => void;
  onDone: () => void;
};

export function SettingsScreen({
  playerSlot,
  sensitivity,
  deadZone,
  invertX,
  invertY,
  onSensitivityChange,
  onDeadZoneChange,
  onInvertXChange,
  onInvertYChange,
  onReset,
  onDone,
}: SettingsScreenProps) {
  return (
    <ControllerShell
      title="Controller Settings"
      step="07"
      showTagline={false}
      rightSlot={<span className="font-mono text-xs">PLAYER 0{playerSlot}</span>}
    >
      <div className="flex h-full min-h-0 w-full flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="min-w-0 border-r border-[#232842] pr-4">
            <div className="flex items-center justify-between">
              <label htmlFor="sensitivity" className="text-sm font-bold text-white">
                SENSITIVITY
              </label>

              <output className="font-mono font-bold text-[#14D9B5]">
                {sensitivity.toFixed(1)}×
              </output>
            </div>

            <input
              id="sensitivity"
              type="range"
              min={0.5}
              max={2.5}
              step={0.1}
              value={sensitivity}
              onChange={(event) => onSensitivityChange(Number(event.target.value))}
              className="h-12 w-full cursor-pointer accent-[#14D9B5]"
            />

            <div className="flex items-center justify-between">
              <label htmlFor="dead-zone" className="text-sm font-bold text-white">
                DEAD ZONE
              </label>

              <output className="font-mono font-bold text-[#14D9B5]">{deadZone}°</output>
            </div>

            <input
              id="dead-zone"
              type="range"
              min={0}
              max={20}
              step={1}
              value={deadZone}
              onChange={(event) => onDeadZoneChange(Number(event.target.value))}
              className="h-12 w-full cursor-pointer accent-[#14D9B5]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="text-sm font-bold text-[#7D859E]">AXIS DIRECTION</h2>

            <button
              type="button"
              aria-pressed={invertX}
              onClick={() => onInvertXChange(!invertX)}
              className="flex min-h-12 w-full items-center justify-between rounded-lg border border-[#232842] bg-[#121526] px-3 font-bold text-white"
            >
              <span>INVERT X</span>
              <span className={`font-mono ${invertX ? "text-[#14D9B5]" : "text-[#7D859E]"}`}>
                {invertX ? "ON" : "OFF"}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={invertY}
              onClick={() => onInvertYChange(!invertY)}
              className="flex min-h-12 w-full items-center justify-between rounded-lg border border-[#232842] bg-[#121526] px-3 font-bold text-white"
            >
              <span>INVERT Y</span>
              <span className={`font-mono ${invertY ? "text-[#14D9B5]" : "text-[#7D859E]"}`}>
                {invertY ? "ON" : "OFF"}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#232842] pt-3">
          <button
            type="button"
            onClick={onReset}
            className="min-h-12 rounded-xl border border-[#232842] bg-[#121526] font-bold text-white"
          >
            RESET DEFAULTS
          </button>

          <button
            type="button"
            onClick={onDone}
            className="min-h-12 rounded-xl bg-gradient-to-b from-[#6657FF] to-[#4B3BEB] font-bold text-white"
          >
            DONE
          </button>
        </div>
      </div>
    </ControllerShell>
  );
}
