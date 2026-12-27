import Phaser from "phaser";
import type { ActionRelay } from "@wiiwooh/shared";

import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import { GameScene } from "./GameScene";

// ---------------------------------------------------------------------------
// Target Rush - party mode.
//
// The pointer aims (inputAdapter.getPointer) and a "fire" action shoots at its
// own x/y, both in -1..1. Every player keeps their own score, and the round
// ends exactly once through GameScene.endRound() with integer scores.
//
// Everything that depends on the canvas size is stored in normalised space, so
// the scene survives the Scale.RESIZE mode used by the host page.
// ---------------------------------------------------------------------------

export type TargetKind = "normal" | "bonus" | "penalty";

/** Points per target. Penalty targets are negative on purpose. */
export const POINTS: Record<TargetKind, number> = { normal: 10, bonus: 30, penalty: -15 };

/** Matches SceneScore / the shared GameResult schema. */
export const SCORE_MIN = -100_000;
export const SCORE_MAX = 100_000;

const SPAWN_MIN_MS = 520;
const SPAWN_MAX_MS = 820;
const MAX_LIVE_TARGETS = 6;
const FIRST_SPAWN_MS = 450;
const SPAWN_GAP = 0.35; // spawn rate speeds up by this fraction over the round
const LIFE_SHRINK = 0.3; // targets live this much shorter by the end
const AIM_ASSIST = 1.15; // a shot just outside the rim still counts
const POP_MS = 140;

const TARGET_SIZE: Record<TargetKind, number> = { normal: 0.15, bonus: 0.105, penalty: 0.13 };
const TARGET_LIFE_MS: Record<TargetKind, number> = { normal: 2400, bonus: 1700, penalty: 2100 };

// Keep targets clear of the HUD bars and of the canvas edges.
const AREA = {
  minX: 0.09,
  maxX: 0.91,
  minY: 0.16,
  maxY: 0.84,
};

const TEX = {
  background: "tr-background",
  flash: "tr-flash",
};

const SPRITES: Record<TargetKind, { idle: string; hit: string; miss: string }> = {
  normal: { idle: "tr-normal", hit: "tr-normal-hit", miss: "tr-normal-miss" },
  bonus: { idle: "tr-bonus", hit: "tr-bonus-hit", miss: "tr-bonus-miss" },
  penalty: { idle: "tr-penalty", hit: "tr-penalty-hit", miss: "tr-penalty-miss" },
};

const SFX = {
  fire: "tr-sfx-fire",
  hit: "tr-sfx-hit",
  bonus: "tr-sfx-bonus",
  penalty: "tr-sfx-penalty",
  tick: "tr-sfx-tick",
  roundEnd: "tr-sfx-round-end",
};

const DEPTH = { background: -10, target: 0, effect: 10, hud: 20, text: 21, banner: 30 };

/** A target as seen by hit detection: normalised position plus a live flag. */
export type Hittable = { nx: number; ny: number; size: number; alive: boolean };

export type PartyTarget = Hittable & {
  kind: TargetKind;
  spawnedAt: number;
  diesAt: number;
  sprite: Phaser.GameObjects.Image;
};

export type ScreenPoint = { x: number; y: number };

/** Pointer space (-1..1, both axes) to canvas pixels. */
export const toScreen = (x: number, y: number, width: number, height: number): ScreenPoint => ({
  x: ((x + 1) / 2) * width,
  y: ((y + 1) / 2) * height,
});

/** Keeps a score a whole number inside the range the shared schema allows. */
export const clampScore = (score: number): number => {
  if (!Number.isFinite(score)) return 0;
  return Math.max(SCORE_MIN, Math.min(SCORE_MAX, Math.round(score)));
};

/** Weighted target mix: 70% normal, 15% bonus, 15% penalty. */
export const kindForRoll = (roll: number): TargetKind => {
  if (roll < 0.7) return "normal";
  if (roll < 0.85) return "bonus";
  return "penalty";
};

/**
 * Nearest live target under a shot, in pixels. `radiusScale` gives the small
 * aim tolerance that makes phone input feel fair.
 */
export const findHit = <T extends Hittable>(
  targets: readonly T[],
  x: number,
  y: number,
  width: number,
  height: number,
  radiusScale: number = AIM_ASSIST,
): T | undefined => {
  const shot = toScreen(x, y, width, height);
  const shortest = Math.min(width, height);
  let best: T | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    if (!target.alive) continue;
    const distance = Math.hypot((target.nx * width - shot.x), (target.ny * height - shot.y));
    const radius = (target.size * shortest * radiusScale) / 2;
    if (distance <= radius && distance < bestDistance) {
      best = target;
      bestDistance = distance;
    }
  }

  return best;
};

/** Countdown text as m:ss, rounding up so the last second shows "0:01". */
export const formatClock = (ms: number): string => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

/**
 * Highest score wins, ties included. A round where nobody scored has no winner
 * to celebrate, but a negative best still wins (scores may legally be below 0).
 */
export const pickWinners = (scores: readonly SceneScore[]): string[] => {
  if (scores.length === 0) return [];

  const best = scores.reduce((top, entry) => Math.max(top, entry.score), Number.NEGATIVE_INFINITY);
  if (best === 0 && scores.every((entry) => entry.score === 0)) return [];

  return scores.filter((entry) => entry.score === best).map((entry) => entry.playerId);
};

const colourOf = (hex: string): number => {
  const value = Phaser.Display.Color.HexStringToColor(hex).color;
  return Number.isFinite(value) ? value : 0xffffff;
};

export class TargetRushScene extends GameScene {
  private background?: Phaser.GameObjects.Image;
  private reticles!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private brandText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private bannerTitle!: Phaser.GameObjects.Text;
  private bannerSub!: Phaser.GameObjects.Text;

  private targets: PartyTarget[] = [];
  private scores = new Map<string, number>();
  private tints = new Map<string, number>();
  private names = new Map<string, string>();
  private scoreTexts = new Map<string, Phaser.GameObjects.Text>();
  private winners = new Set<string>();

  private startedAt: number | null = null;
  private nextSpawnAt = 0;
  private finished = false;
  private lastTickSecond = Number.POSITIVE_INFINITY;
  private lastSfxAt = new Map<string, number>();

  constructor() {
    super("TargetRush");
  }

  preload(): void {
    const base = "/assets/target-rush";

    this.load.image(TEX.background, `${base}/background.png`);
    this.load.image(TEX.flash, `${base}/sprites/fire-flash.png`);

    for (const kind of Object.keys(SPRITES) as TargetKind[]) {
      const sprite = SPRITES[kind];
      this.load.image(sprite.idle, `${base}/sprites/target-${kind}.png`);
      this.load.image(sprite.hit, `${base}/sprites/target-${kind}-hit.png`);
      this.load.image(sprite.miss, `${base}/sprites/target-${kind}-miss.png`);
    }

    this.load.audio(SFX.fire, `${base}/audio/fire.ogg`);
    this.load.audio(SFX.hit, `${base}/audio/hit.ogg`);
    this.load.audio(SFX.bonus, `${base}/audio/bonus.ogg`);
    this.load.audio(SFX.penalty, `${base}/audio/penalty.ogg`);
    this.load.audio(SFX.tick, `${base}/audio/tick.ogg`);
    this.load.audio(SFX.roundEnd, `${base}/audio/round-end.ogg`);
  }

  create(): void {
    // A restarted scene must not inherit state from the previous round.
    this.targets = [];
    this.scores = new Map();
    this.tints = new Map();
    this.names = new Map();
    this.scoreTexts = new Map();
    this.winners = new Set();
    this.lastSfxAt = new Map();
    this.startedAt = null;
    this.nextSpawnAt = 0;
    this.finished = false;
    this.lastTickSecond = Number.POSITIVE_INFINITY;

    const { width: W, height: H } = this.scale;

    if (this.textures.exists(TEX.background)) {
      this.background = this.add.image(W / 2, H / 2, TEX.background).setDepth(DEPTH.background);
    }

    this.reticles = this.add.graphics().setDepth(DEPTH.effect + 1);
    this.hud = this.add.graphics().setDepth(DEPTH.hud);

    this.brandText = this.add
      .text(0, 0, "TARGET RUSH", this.hudStyle(0.028, "#F4F1E8"))
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.text)
      .setAlpha(0.6);

    this.timerText = this.add
      .text(0, 0, formatClock(this.durationMs), this.hudStyle(0.06, "#F7D892"))
      .setOrigin(0.5)
      .setDepth(DEPTH.text);

    this.bannerTitle = this.add
      .text(0, 0, "Time!", this.hudStyle(0.1, "#F7D892"))
      .setOrigin(0.5)
      .setDepth(DEPTH.banner)
      .setVisible(false);

    this.bannerSub = this.add
      .text(0, 0, "", this.hudStyle(0.036, "#F4F1E8"))
      .setOrigin(0.5)
      .setDepth(DEPTH.banner)
      .setVisible(false);

    this.syncPlayers();
    this.layout();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    inputAdapter.drainActions(); // drop anything queued before the round started
  }

  update(time: number): void {
    // Always drain: a scene that stops reading would fill the adapter's queue.
    const actions = inputAdapter.drainActions();

    if (this.startedAt === null) {
      this.startedAt = time;
      this.nextSpawnAt = time + FIRST_SPAWN_MS;
    }

    const W = this.scale.width;
    const H = this.scale.height;
    if (W <= 0 || H <= 0) return; // canvas not laid out yet

    const elapsed = time - this.startedAt;
    this.tickTimer(elapsed);

    if (!this.finished && elapsed >= this.durationMs) this.finishRound();

    if (!this.finished) {
      this.syncPlayers();
      this.handleShots(actions, W, H);
      this.spawnIfDue(time, elapsed, W, H);
    }

    this.updateTargets(time, W, H);
    this.drawReticles(W, H);
  }

  // ------------------------------------------------------------------ loop

  private tickTimer(elapsed: number): void {
    const remaining = Math.max(0, this.durationMs - elapsed);
    this.timerText.setText(formatClock(remaining));

    const seconds = Math.ceil(remaining / 1000);
    if (seconds === this.lastTickSecond) return;
    this.lastTickSecond = seconds;

    if (this.finished || seconds <= 0 || seconds > 3) return;
    this.timerText.setColor("#FF7A7A");
    this.playSound(SFX.tick, 0.45);
  }

  private handleShots(actions: ActionRelay[], W: number, H: number): void {
    for (const action of actions) {
      if (action.kind !== "fire") continue; // swings belong to other games

      const current = this.scores.get(action.playerId);
      if (current === undefined) continue; // not a player in this round

      const tint = this.tints.get(action.playerId) ?? 0xffffff;
      const shot = toScreen(action.x, action.y, W, H);
      this.playSound(SFX.fire, 0.32, 45);
      this.showFlash(shot.x, shot.y, tint, W, H);

      const hit = findHit(this.targets, action.x, action.y, W, H);
      if (!hit) continue;

      hit.alive = false;
      const index = this.targets.indexOf(hit);
      if (index >= 0) this.targets.splice(index, 1);

      const points = POINTS[hit.kind];
      this.scores.set(action.playerId, clampScore(current + points));
      this.refreshScore(action.playerId);

      this.showBurst(hit);
      this.showPopup(hit.nx * W, hit.ny * H, points);

      if (hit.kind === "bonus") this.playSound(SFX.bonus, 0.5);
      else if (hit.kind === "penalty") this.playSound(SFX.penalty, 0.5);
      else this.playSound(SFX.hit, 0.5);
    }
  }

  private spawnIfDue(time: number, elapsed: number, W: number, H: number): void {
    if (time < this.nextSpawnAt) return;

    const progress = Phaser.Math.Clamp(elapsed / this.durationMs, 0, 1);
    this.nextSpawnAt = time + Phaser.Math.Between(SPAWN_MIN_MS, SPAWN_MAX_MS) * (1 - SPAWN_GAP * progress);

    if (this.targets.length >= MAX_LIVE_TARGETS) return;
    this.spawnTarget(time, progress, W, H);
  }

  private spawnTarget(time: number, progress: number, W: number, H: number): void {
    const kind = kindForRoll(Math.random());
    const size = TARGET_SIZE[kind];
    const texture = SPRITES[kind].idle;
    if (!this.textures.exists(texture)) return; // assets failed to load; keep playing

    let nx = 0.5;
    let ny = 0.5;
    for (let attempt = 0; attempt < 8; attempt++) {
      nx = Phaser.Math.FloatBetween(AREA.minX, AREA.maxX);
      ny = Phaser.Math.FloatBetween(AREA.minY, AREA.maxY);
      if (this.isSpotFree(nx, ny, size, W, H)) break;
    }

    const sprite = this.add
      .image(nx * W, ny * H, texture)
      .setDepth(DEPTH.target)
      .setAlpha(0);
    sprite.setDisplaySize(size * Math.min(W, H), size * Math.min(W, H));

    this.targets.push({
      kind,
      nx,
      ny,
      size,
      spawnedAt: time,
      diesAt: time + TARGET_LIFE_MS[kind] * (1 - LIFE_SHRINK * progress),
      alive: true,
      sprite,
    });
  }

  /** Rejects a spawn position that would sit on top of a live target. */
  private isSpotFree(nx: number, ny: number, size: number, W: number, H: number): boolean {
    const shortest = Math.min(W, H);
    return this.targets.every((other) => {
      const distance = Math.hypot((other.nx - nx) * W, (other.ny - ny) * H);
      return distance > ((other.size + size) * shortest) / 2;
    });
  }

  private updateTargets(time: number, W: number, H: number): void {
    const shortest = Math.min(W, H);

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const target = this.targets[i];
      const pop = Math.min(1, (time - target.spawnedAt) / POP_MS);
      const shown = target.size * shortest * (0.65 + 0.35 * pop);

      target.sprite
        .setPosition(target.nx * W, target.ny * H)
        .setDisplaySize(shown, shown)
        .setAlpha(pop < 0.5 ? pop * 2 : 1);

      if (time < target.diesAt) continue;

      target.alive = false;
      this.targets.splice(i, 1);
      this.showMiss(target);
    }
  }

  private finishRound(): void {
    this.finished = true;
    this.timerText.setText("0:00").setColor("#FF7A7A");

    // Whatever is left on screen fades out; nothing may be scored after this.
    for (const target of this.targets) {
      target.alive = false;
      this.tweens.add({
        targets: target.sprite,
        alpha: 0,
        duration: 300,
        ease: "Quad.easeIn",
        onComplete: () => target.sprite.destroy(),
      });
    }
    this.targets = [];

    const scores: SceneScore[] = this.players.map((player) => ({
      playerId: player.id,
      score: clampScore(this.scores.get(player.id) ?? 0),
    }));

    this.markWinners(scores);
    this.endRound(scores); // idempotent in GameScene, so a restart can't double-report
    this.playSound(SFX.roundEnd, 0.6);
    this.showBanner(scores);
  }

  private markWinners(scores: SceneScore[]): void {
    for (const playerId of pickWinners(scores)) this.winners.add(playerId);
    for (const playerId of this.winners) this.refreshScore(playerId);
  }

  private showBanner(scores: SceneScore[]): void {
    const winnerNames = [...this.winners].map((id) => this.names.get(id) ?? id);
    let subtitle = "No points scored";

    if (scores.length === 1 && winnerNames.length === 1) {
      subtitle = `${winnerNames[0]} scored ${scores[0].score}`;
    } else if (winnerNames.length === scores.length && scores.length > 1) {
      subtitle = "All square!";
    } else if (winnerNames.length === 1) {
      subtitle = `${winnerNames[0]} wins!`;
    } else if (winnerNames.length > 1) {
      subtitle = `${winnerNames.join(" + ")} tie!`;
    }

    this.bannerTitle.setVisible(true).setAlpha(0);
    this.bannerSub.setText(subtitle).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: [this.bannerTitle, this.bannerSub], alpha: 1, duration: 320, ease: "Quad.easeOut" });
  }

  // --------------------------------------------------------------- drawing

  private drawReticles(W: number, H: number): void {
    const g = this.reticles;
    g.clear();

    const shortest = Math.min(W, H);
    const radius = Math.max(14, shortest * 0.024);

    for (const player of this.players) {
      const pointer = inputAdapter.getPointer(player.id);
      if (!pointer) continue;

      const { x, y } = toScreen(pointer.x, pointer.y, W, H);
      const stale = inputAdapter.isStale(player.id);
      const tint = this.tints.get(player.id) ?? colourOf(player.color);
      const alpha = stale ? 0.3 : 1;
      const arm = Math.max(5, shortest * 0.008);

      g.lineStyle(Math.max(2, shortest * 0.0024), tint, alpha);
      g.strokeCircle(x, y, radius);
      g.lineBetween(x - radius - arm, y, x - radius + arm * 0.3, y);
      g.lineBetween(x + radius - arm * 0.3, y, x + radius + arm, y);
      g.lineBetween(x, y - radius - arm, x, y - radius + arm * 0.3);
      g.lineBetween(x, y + radius - arm * 0.3, x, y + radius + arm);

      g.fillStyle(tint, alpha);
      g.fillCircle(x, y, Math.max(1.5, shortest * 0.0022));
    }
  }

  private layout(): void {
    const W = this.scale.width;
    const H = this.scale.height;
    if (W <= 0 || H <= 0) return;

    const shortest = Math.min(W, H);
    const topBar = Phaser.Math.Clamp(shortest * 0.075, 44, 88);
    const bottomBar = Phaser.Math.Clamp(shortest * 0.085, 46, 96);

    if (this.background && this.textures.exists(TEX.background)) {
      const frame = this.textures.getFrame(TEX.background);
      const cover = Math.max(W / frame.width, H / frame.height);
      this.background.setPosition(W / 2, H / 2).setScale(cover);
    }

    this.hud.clear();
    this.hud.fillStyle(0x070a12, 0.62);
    this.hud.fillRect(0, 0, W, topBar);
    this.hud.fillRect(0, H - bottomBar, W, bottomBar);
    this.hud.lineStyle(2, 0xe0b15a, 0.45);
    this.hud.lineBetween(0, topBar, W, topBar);
    this.hud.lineBetween(0, H - bottomBar, W, H - bottomBar);

    this.brandText.setFontSize(Math.round(Math.max(11, topBar * 0.3))).setPosition(W * 0.018, topBar / 2);
    this.timerText.setFontSize(Math.round(topBar * 0.62)).setPosition(W / 2, topBar / 2);

    const players = this.players;
    players.forEach((player, index) => {
      const label = this.scoreTexts.get(player.id);
      if (!label) return;
      const x = players.length === 1 ? W / 2 : (W * (index + 1)) / (players.length + 1);
      label.setFontSize(Math.round(Math.max(12, bottomBar * 0.42))).setPosition(x, H - bottomBar / 2);
    });

    const titleSize = Math.max(28, shortest * 0.1);
    this.bannerTitle.setFontSize(Math.round(titleSize)).setPosition(W / 2, H * 0.38);
    this.bannerSub
      .setFontSize(Math.round(Math.max(14, shortest * 0.036)))
      .setPosition(W / 2, H * 0.38 + titleSize * 0.85);
  }

  private showFlash(x: number, y: number, tint: number, W: number, H: number): void {
    if (!this.textures.exists(TEX.flash)) return;

    const size = Math.min(W, H) * 0.17;
    const flash = this.add
      .image(x, y, TEX.flash)
      .setDepth(DEPTH.effect)
      .setAlpha(0.9)
      .setAngle(Phaser.Math.Between(0, 359))
      .setTint(tint);
    flash.setDisplaySize(size, size);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      scale: flash.scale * 1.35,
      duration: 170,
      ease: "Quad.easeOut",
      onComplete: () => flash.destroy(),
    });
  }

  private showBurst(target: PartyTarget): void {
    target.sprite.setTexture(SPRITES[target.kind].hit);
    this.tweens.add({
      targets: target.sprite,
      alpha: 0,
      scale: target.sprite.scale * 1.3,
      duration: 220,
      ease: "Quad.easeOut",
      onComplete: () => target.sprite.destroy(),
    });
  }

  private showMiss(target: PartyTarget): void {
    target.sprite.setTexture(SPRITES[target.kind].miss);
    this.tweens.add({
      targets: target.sprite,
      alpha: 0,
      y: target.sprite.y + 18,
      duration: 260,
      ease: "Quad.easeIn",
      onComplete: () => target.sprite.destroy(),
    });
  }

  private showPopup(x: number, y: number, points: number): void {
    const shortest = Math.min(this.scale.width, this.scale.height);
    const positive = points >= 0;

    const popup = this.add
      .text(x, y, `${positive ? "+" : ""}${points}`, {
        fontFamily: "monospace",
        fontStyle: "bold",
        fontSize: `${Math.round(Math.max(14, shortest * 0.032))}px`,
        color: positive ? "#F7D892" : "#FF8A8A",
        stroke: "#06080F",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.banner);

    this.tweens.add({
      targets: popup,
      y: y - shortest * 0.06,
      alpha: 0,
      duration: 650,
      ease: "Quad.easeOut",
      onComplete: () => popup.destroy(),
    });
  }

  // ------------------------------------------------------------------- HUD

  private hudStyle(size: number, colour: string): Phaser.Types.GameObjects.Text.TextStyle {
    const shortest = Math.min(this.scale.width, this.scale.height);
    return {
      fontFamily: "monospace",
      fontStyle: "bold",
      fontSize: `${Math.round(Math.max(12, shortest * size))}px`,
      color: colour,
      stroke: "#06080F",
      strokeThickness: 4,
    };
  }

  /** Adds, drops and recolours HUD labels so a mid-round join is not missed. */
  private syncPlayers(): void {
    let changed = false;

    for (const player of this.players) {
      if (!this.scores.has(player.id)) {
        this.scores.set(player.id, 0);
        changed = true;
      }
      if (!this.tints.has(player.id)) {
        this.tints.set(player.id, colourOf(player.color));
      }
      if (!this.names.has(player.id)) {
        this.names.set(player.id, player.name);
      }
      if (!this.scoreTexts.has(player.id)) {
        this.scoreTexts.set(player.id, this.makeScore(player));
        changed = true;
      }
    }

    const playing = new Set(this.players.map((player) => player.id));
    for (const [id, label] of this.scoreTexts) {
      if (playing.has(id)) continue;
      label.destroy();
      this.scoreTexts.delete(id);
      this.scores.delete(id);
      changed = true;
    }

    if (changed) this.layout();
  }

  private makeScore(player: ScenePlayer): Phaser.GameObjects.Text {
    return this.add
      .text(0, 0, `${player.name}  0`, this.hudStyle(0.036, player.color))
      .setOrigin(0.5)
      .setDepth(DEPTH.text);
  }

  private refreshScore(playerId: string): void {
    const label = this.scoreTexts.get(playerId);
    if (!label) return;

    const name = this.names.get(playerId) ?? playerId;
    const score = this.scores.get(playerId) ?? 0;
    const crown = this.winners.has(playerId) ? " ★" : "";
    label.setText(`${name}  ${score}${crown}`);
  }

  // ----------------------------------------------------------------- audio

  /** Sounds must never break the game: missing keys and blocked audio are ignored. */
  private playSound(key: string, volume: number, minGapMs = 0): void {
    try {
      if (!this.cache.audio.exists(key)) return;

      const now = this.time.now;
      const last = this.lastSfxAt.get(key) ?? Number.NEGATIVE_INFINITY;
      if (now - last < minGapMs) return;
      this.lastSfxAt.set(key, now);

      this.sound.play(key, { volume });
    } catch {
      // Audio is a nicety; a device that blocks it still gets a playable game.
    }
  }

  // --------------------------------------------------------------- shutdown

  private handleShutdown(): void {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.tweens.killAll();

    for (const target of this.targets) target.sprite.destroy();
    this.targets = [];
    this.scores.clear();
    this.tints.clear();
    this.names.clear();
    this.scoreTexts.clear();
    this.winners.clear();
    this.lastSfxAt.clear();

    this.startedAt = null;
    this.finished = false;
    this.lastTickSecond = Number.POSITIVE_INFINITY;
  }
}
