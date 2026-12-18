import { useState } from "react";
import JoinScreen from "../components/controller/JoinScreen";
import MotionPermissionScreen from "../components/controller/MotionPermissionScreen";
import type { MotionPermissionState } from "../components/controller/MotionPermissionScreen";
import CalibrationScreen from "../components/controller/CalibrationScreen";
import RotateOverlay from "../components/controller/RotateOverlay";

type Screen =
  | "join"
  | MotionPermissionState
  | "calibration"
  | "calibration-success"
  | "rotate";

export default function DevControllerPage() {
  const [screen, setScreen] = useState<Screen>("join");
  const [message, setMessage] = useState("");

  function changeScreen(nextScreen: Screen) {
    setScreen(nextScreen);
    setMessage("");
  }

  return (
    <div className="min-h-dvh flex flex-col">

      <div className="flex items-center justify-center gap-3 p-2">
        <label htmlFor="preview-state">Preview State:</label>

        <select
          id="preview-state"
          value={screen}
          onChange={(e) =>
            changeScreen(e.target.value as Screen)
          }
          className="bg-surface border border-muted rounded-lg p-2 min-h-12"
        >
          <option value="join">Join Room</option>
          <option value="not-asked">Permission Needed</option>
          <option value="granted">Motion Granted</option>
          <option value="denied">Motion Denied</option>
          <option value="unavailable">Motion Unavailable</option>
          <option value="unsupported">Motion Unsupported</option>
          <option value="calibration">Calibration</option>
          <option value="calibration-success">Calibration Success</option>
          <option value="rotate">Rotate Phone</option>
        </select>
      </div>

      {message && (
        <p role="status" className="text-center text-sm text-accent">
          {message}
        </p>
      )}

      <div className="hidden portrait:flex flex-1">
        <RotateOverlay />
      </div>

      <div className="flex flex-1 portrait:hidden">

        {screen === "join" ? (
          <JoinScreen
            initialRoomCode="ABCD"
            takenPlayers={[1]}
            onJoin={() => changeScreen("not-asked")}
          />
        ) : screen === "rotate" ? (
          <RotateOverlay />
        ) : screen === "calibration" ||
          screen === "calibration-success" ? (
          <CalibrationScreen
            calibrated={screen === "calibration-success"}
            onCalibrate={() =>
              changeScreen("calibration-success")
            }
            onContinue={() =>
              setMessage("Calibration complete. Ready to play!")
            }
          />
        ) : (
          <MotionPermissionScreen
            state={screen}
            onEnableMotion={() => changeScreen("granted")}
            onRetry={() => changeScreen("not-asked")}
            onContinue={() => changeScreen("calibration")}
            onHelp={() => setMessage(
              "Check motion permissions or use a supported phone."
            )}
          />
        )}

      </div>
    </div>
  );
}