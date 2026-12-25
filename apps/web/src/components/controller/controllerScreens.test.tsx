import type { ReactElement, ReactNode } from "react";
import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DevControllerPage from "../../pages/DevControllerPage";
import { LobbyWaitScreen } from "./LobbyWaitScreen";
import { PlayScreen } from "./PlayScreen";
import { DEFAULT_SENSITIVITY, SettingsScreen } from "./SettingsScreen";
import { StatusScreen } from "./StatusScreen";
import { WiiwoohLogoMark } from "./WiiwoohBrand";

type AnyElement = ReactElement<Record<string, unknown>>;

function expandElement(node: ReactNode): AnyElement[] {
  if (!node || typeof node !== "object") return [];
  if (Array.isArray(node)) return node.flatMap(expandElement);
  if (!isValidElement(node)) return [];

  const el = node as AnyElement;
  if (el.type === WiiwoohLogoMark) return [];
  if (typeof el.type === "function") {
    const fn = el.type as (props: Record<string, unknown>) => ReactNode;
    return expandElement(fn(el.props));
  }

  return [el, ...expandElement(el.props.children as ReactNode)];
}

function findByAriaLabel(root: ReactNode, label: string): AnyElement | undefined {
  return expandElement(root).find((el) => el.props["aria-label"] === label);
}

describe("Controller screens (C4, C5, C7, C8)", () => {
  it("renders LobbyWaitScreen (C4) with player info, room code, and motion status", () => {
    const onOpenSettings = vi.fn();
    const htmlReady = renderToStaticMarkup(
      <LobbyWaitScreen
        roomCode="W7KP"
        playerName="Maya"
        playerColor="sky"
        playerSlot={1}
        motionReady
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(htmlReady).toContain("ROOM LINKED");
    expect(htmlReady).toContain("W 7 K P");
    expect(htmlReady).toContain("Maya");
    expect(htmlReady).toContain("PLAYER 01");
    expect(htmlReady).toContain("MOTION READY");
    expect(htmlReady).toContain("WAITING FOR HOST");

    const htmlPending = renderToStaticMarkup(
      <LobbyWaitScreen
        roomCode="W7KP"
        playerName="Maya"
        playerColor="sky"
        motionReady={false}
      />,
    );
    expect(htmlPending).toContain("NOT CALIBRATED");
  });

  it("renders PlayScreen (C5) and invokes Fire and Recenter callbacks unless disabled", () => {
    const onFire = vi.fn();
    const onRecenter = vi.fn();
    const onOpenSettings = vi.fn();

    const tree = (
      <PlayScreen
        playerName="Maya"
        playerColor="sky"
        playerSlot={1}
        onFire={onFire}
        onRecenter={onRecenter}
        onOpenSettings={onOpenSettings}
      />
    );

    const html = renderToStaticMarkup(tree);
    expect(html).toContain("FIRE");
    expect(html).toContain("RECENTER");
    expect(html).toContain("Maya");

    const fireBtn = findByAriaLabel(tree, "Fire");
    const recenterBtn = findByAriaLabel(tree, "Recenter pointer");
    expect(fireBtn).toBeDefined();
    expect(recenterBtn).toBeDefined();

    (fireBtn!.props.onClick as () => void)();
    (recenterBtn!.props.onClick as () => void)();
    expect(onFire).toHaveBeenCalledTimes(1);
    expect(onRecenter).toHaveBeenCalledTimes(1);

    // Disabled state blocks interaction
    const disabledFire = vi.fn();
    const disabledRecenter = vi.fn();
    const disabledTree = (
      <PlayScreen
        playerName="Maya"
        playerColor="sky"
        disabled
        onFire={disabledFire}
        onRecenter={disabledRecenter}
      />
    );
    const dFire = findByAriaLabel(disabledTree, "Fire");
    const dRecenter = findByAriaLabel(disabledTree, "Recenter pointer");
    expect(dFire?.props.disabled).toBe(true);
    expect(dRecenter?.props.disabled).toBe(true);
    if (!dFire?.props.disabled) (dFire?.props.onClick as () => void)();
    if (!dRecenter?.props.disabled) (dRecenter?.props.onClick as () => void)();
    expect(disabledFire).not.toHaveBeenCalled();
    expect(disabledRecenter).not.toHaveBeenCalled();
  });

  it("renders SettingsScreen (C7) with controlled sensitivity slider and callback", () => {
    const onSensitivityChange = vi.fn();
    const onResetDefaults = vi.fn();
    const onDone = vi.fn();

    const tree = (
      <SettingsScreen
        playerName="Maya"
        playerSlot={1}
        sensitivity={DEFAULT_SENSITIVITY}
        onSensitivityChange={onSensitivityChange}
        onResetDefaults={onResetDefaults}
        onDone={onDone}
      />
    );

    const html = renderToStaticMarkup(tree);
    expect(html).toContain("CONTROLLER SETTINGS");
    expect(html).toContain("1.4×");
    expect(html).toContain("PLAYER 01 / MAYA");

    const slider = findByAriaLabel(tree, "Sensitivity");
    expect(slider).toBeDefined();
    expect(slider?.props.value).toBe(DEFAULT_SENSITIVITY);

    (slider!.props.onChange as (e: { target: { value: string } }) => void)({
      target: { value: "2.1" },
    });
    expect(onSensitivityChange).toHaveBeenCalledWith(2.1);
  });

  it("renders all three StatusScreen (C8) variants and wires callbacks", () => {
    const onReconnect = vi.fn();
    const onJoinAnotherRoom = vi.fn();

    const discTree = (
      <StatusScreen
        status="disconnected"
        roomCode="W7KP"
        onReconnect={onReconnect}
        onJoinAnotherRoom={onJoinAnotherRoom}
      />
    );
    const discHtml = renderToStaticMarkup(discTree);
    expect(discHtml).toContain("CONNECTION LOST");
    expect(discHtml).toContain("ROOM LINK OFF");
    expect(discHtml).toContain("RECONNECT");
    expect(discHtml).toContain("JOIN ANOTHER ROOM");

    const reconHtml = renderToStaticMarkup(
      <StatusScreen status="reconnecting" roomCode="W7KP" retryAttempt={2} maxRetries={5} />,
    );
    expect(reconHtml).toContain("RECONNECTING...");
    expect(reconHtml).toContain("RETRY 02 / 05");

    const kickedHtml = renderToStaticMarkup(
      <StatusScreen status="kicked" roomCode="W7KP" />,
    );
    expect(kickedHtml).toContain("YOU WERE REMOVED");
    expect(kickedHtml).toContain("REMOVED BY HOST");
  });

  it("exposes all existing and new controller states in DevControllerPage", () => {
    const html = renderToStaticMarkup(<DevControllerPage />);
    for (const label of [
      "Join",
      "Perm: Ask",
      "Cal: Wait",
      "Lobby",
      "Play",
      "Settings",
      "Stat: Disc",
      "Stat: Recon",
      "Stat: Kick",
      "Rotate",
    ]) {
      expect(html).toContain(label);
    }
  });
});
