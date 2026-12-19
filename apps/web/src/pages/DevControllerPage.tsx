import { useState } from "react";
import { JoinScreen } from "../components/controller/JoinScreen";
import { MotionScreen, type MotionState } from "../components/controller/MotionScreen";
import { CalibrateScreen } from "../components/controller/CalibrateScreen";
import { RotatePhone } from "../components/controller/Frame";

type Screen = "join" | MotionState | "waiting" | "success" | "rotate";
const screens: Screen[] = [
  "join",
  "not-asked",
  "granted",
  "denied",
  "unsupported",
  "unavailable",
  "waiting",
  "success",
  "rotate",
];

export default function DevControllerPage() {
  const [screen, show] = useState<Screen>("join");
  function preview() {
    switch (screen) {
      case "join":
        return (
          <JoinScreen
            initialRoomCode="WKPX"
            takenColors={["pink"]}
            onJoin={() => show("not-asked")}
          />
        );
      case "rotate":
        return <RotatePhone />;
      case "waiting":
      case "success":
        return (
          <CalibrateScreen
            state={screen}
            onCalibrate={() => show("success")}
            onContinue={() => show("join")}
          />
        );
      default:
        return (
          <MotionScreen
            state={screen}
            onEnableMotion={() => show("granted")}
            onRetry={() => show("not-asked")}
            onContinue={() => show("waiting")}
            onHelp={() =>
              window.alert(
                "Open the link in your phone’s browser, check motion permissions in site settings, and reload. If motion is unsupported, try a different phone.",
              )
            }
          />
        );
    }
  }
  return (
    <>
      {preview()}
      <select
        aria-label="Preview controller state"
        className="controller-preview"
        value={screen}
        onChange={(event) => show(event.target.value as Screen)}
      >
        {screens.map((value) => (
          <option key={value} value={value}>
            dev / {value}
          </option>
        ))}
      </select>
    </>
  );
}
