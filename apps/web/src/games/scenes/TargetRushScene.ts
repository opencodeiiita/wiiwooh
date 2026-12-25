import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import { GameScene } from "./GameScene";

export type TargetCategory = "normal" | "bonus" | "penalty";

export const NORMAL_POINTS = 10;
export const BONUS_POINTS = 25;
export const PENALTY_POINTS = 15;
export const MAX_ACTIVE_TARGETS = 7;

export interface ActiveTargetState {
  id: number;
  category: TargetCategory;
  x: number;
  y: number;
  radius: number;
  remainingMs: number;
  maxLifeMs: number;
  renderOrder: number;
  hit: boolean;
  expired: boolean;
}

export interface FireHitResult {
  target: ActiveTargetState;
  delta: number;
  newScore: number;
}

interface TargetEntity extends ActiveTargetState {
  sprite: Phaser.GameObjects.Image;
  pulsePhase: number;
}

interface ScoreBadge {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
}

/** Returns true when normalized pointer/fire coordinates are finite numbers. */
export function isValidNormalizedCoord(nx: number, ny: number): boolean {
  return Number.isFinite(nx) && Number.isFinite(ny);
}

/** Clamps normalized coordinates [-1, 1] and maps them to screen pixels. */
export function toScreenCoords(
  nx: number,
  ny: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const safeW = Number.isFinite(width) && width > 0 ? width : 1;
  const safeH = Number.isFinite(height) && height > 0 ? height : 1;
  const clampedX = Number.isFinite(nx) ? Math.max(-1, Math.min(1, nx)) : 0;
  const clampedY = Number.isFinite(ny) ? Math.max(-1, Math.min(1, ny)) : 0;
  return {
    x: ((clampedX + 1) / 2) * safeW,
    y: ((clampedY + 1) / 2) * safeH,
  };
}

/** Returns the score delta for a target category. */
export function getTargetScoreDelta(category: TargetCategory): number {
  switch (category) {
    case "bonus":
      return BONUS_POINTS;
    case "penalty":
      return -PENALTY_POINTS;
    case "normal":
      return NORMAL_POINTS;
  }
}

/** Applies a score delta while keeping scores as non-negative integers. */
export function applyScoreDelta(currentScore: number, delta: number): number {
  const base = Number.isFinite(currentScore) ? Math.round(currentScore) : 0;
  const change = Number.isFinite(delta) ? Math.round(delta) : 0;
  return Math.max(0, base + change);
}

/** Formats remaining milliseconds as a non-negative integer second count. */
export function formatCountdownSeconds(remainingMs: number): number {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return 0;
  return Math.ceil(remainingMs / 1000);
}

/**
 * Resolves a single shot at (shotX, shotY) against active targets.
 * When targets overlap, prefers the topmost target (highest renderOrder), breaking ties by closest center.
 * Marks the hit target immediately so it cannot be scored twice.
 */
export function resolveFireHit<T extends ActiveTargetState>(
  targets: readonly T[],
  shotX: number,
  shotY: number,
  playerId: string,
  scores: Map<string, number>,
): FireHitResult | null {
  if (!Number.isFinite(shotX) || !Number.isFinite(shotY)) {
    return null;
  }

  let bestTarget: T | null = null;
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    if (target.hit || target.expired) continue;
    const dx = shotX - target.x;
    const dy = shotY - target.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > target.radius * target.radius) continue;

    if (
      !bestTarget ||
      target.renderOrder > bestTarget.renderOrder ||
      (target.renderOrder === bestTarget.renderOrder && distSq < bestDistSq)
    ) {
      bestTarget = target;
      bestDistSq = distSq;
    }
  }

  if (!bestTarget) return null;

  bestTarget.hit = true;
  const delta = getTargetScoreDelta(bestTarget.category);
  const current = scores.get(playerId) ?? 0;
  const newScore = applyScoreDelta(current, delta);
  scores.set(playerId, newScore);

  return { target: bestTarget, delta, newScore };
}

/** Builds deterministic non-negative integer final scores for all active players. */
export function buildFinalScores(
  players: readonly ScenePlayer[],
  scores: ReadonlyMap<string, number>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: applyScoreDelta(scores.get(p.id) ?? 0, 0),
  }));
}

function parseColor(hex: string): number {
  try {
    return Phaser.Display.Color.HexStringToColor(hex).color;
  } catch {
    return 0xffffff;
  }
}

export class TargetRushScene extends GameScene {
  private bgImage: Phaser.GameObjects.Image | null = null;
  private bgTint: Phaser.GameObjects.Rectangle | null = null;
  private reticleGraphics: Phaser.GameObjects.Graphics | null = null;
  private countdownBg: Phaser.GameObjects.Graphics | null = null;
  private countdownText: Phaser.GameObjects.Text | null = null;
  private legendText: Phaser.GameObjects.Text | null = null;
  private endBanner: Phaser.GameObjects.Text | null = null;

  private targets: TargetEntity[] = [];
  private scores = new Map<string, number>();
  private scoreBadges = new Map<string, ScoreBadge>();

  private remainingMs = 0;
  private spawnCooldownMs = 0;
  private lastCountdownSec = -1;
  private nextTargetId = 1;
  private roundFinished = false;
  private isShutDown = false;

  constructor() {
    super("TargetRush");
  }

  override init(): void {
    super.init();
    this.targets = [];
    this.scores = new Map();
    this.scoreBadges = new Map();
    this.remainingMs = Math.max(0, this.durationMs);
    this.spawnCooldownMs = 120;
    this.lastCountdownSec = -1;
    this.nextTargetId = 1;
    this.roundFinished = false;
    this.isShutDown = false;
    this.bgImage = null;
    this.bgTint = null;
    this.reticleGraphics = null;
    this.countdownBg = null;
    this.countdownText = null;
    this.legendText = null;
    this.endBanner = null;
  }

  preload(): void {
    if (!this.textures.exists("tr-background")) {
      this.load.image("tr-background", "/assets/target-rush/background.png");
    }

    const spriteAssets: Array<[string, string]> = [
      ["tr-target-normal", "/assets/target-rush/sprites/target-normal.png"],
      ["tr-target-normal-hit", "/assets/target-rush/sprites/target-normal-hit.png"],
      ["tr-target-normal-miss", "/assets/target-rush/sprites/target-normal-miss.png"],
      ["tr-target-bonus", "/assets/target-rush/sprites/target-bonus.png"],
      ["tr-target-bonus-hit", "/assets/target-rush/sprites/target-bonus-hit.png"],
      ["tr-target-bonus-miss", "/assets/target-rush/sprites/target-bonus-miss.png"],
      ["tr-target-penalty", "/assets/target-rush/sprites/target-penalty.png"],
      ["tr-target-penalty-hit", "/assets/target-rush/sprites/target-penalty-hit.png"],
      ["tr-target-penalty-miss", "/assets/target-rush/sprites/target-penalty-miss.png"],
      ["tr-fire-flash", "/assets/target-rush/sprites/fire-flash.png"],
    ];
    for (const [key, path] of spriteAssets) {
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    }

    const audioAssets: Array<[string, string]> = [
      ["tr-fire", "/assets/target-rush/audio/fire.ogg"],
      ["tr-hit", "/assets/target-rush/audio/hit.ogg"],
      ["tr-bonus", "/assets/target-rush/audio/bonus.ogg"],
      ["tr-penalty", "/assets/target-rush/audio/penalty.ogg"],
      ["tr-tick", "/assets/target-rush/audio/tick.ogg"],
      ["tr-round-end", "/assets/target-rush/audio/round-end.ogg"],
    ];
    for (const [key, path] of audioAssets) {
      if (!this.cache.audio.exists(key)) {
        this.load.audio(key, path);
      }
    }
  }

  create(): void {
    const { width: W, height: H } = this.scale;

    if (this.textures.exists("tr-background")) {
      this.bgImage = this.add.image(W / 2, H / 2, "tr-background").setDepth(0);
    }
    this.bgTint = this.add.rectangle(W / 2, H / 2, W, H, 0x090d16, 0.2).setDepth(1);
    this.reticleGraphics = this.add.graphics().setDepth(35);

    for (const player of this.players) {
      this.scores.set(player.id, 0);
    }

    this.createHud(W, H);
    this.layoutScene(W, H);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    // Discard stale actions queued prior to scene start
    inputAdapter.drainActions();

    if (this.remainingMs <= 0) {
      this.finishRound();
    }
  }

  override update(_time: number, delta: number): void {
    if (this.isShutDown || this.roundFinished) return;

    const { width: W, height: H } = this.scale;
    const minDim = Math.min(W, H);

    // 1. Update countdown timer
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    this.updateCountdownHud();

    if (this.remainingMs <= 0) {
      this.finishRound();
      return;
    }

    // 2. Process fire actions using their normalized x, y coordinates
    const actions = inputAdapter.drainActions();
    for (const action of actions) {
      if (action.kind !== "fire") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;
      if (!isValidNormalizedCoord(action.x, action.y)) continue;

      const { x: shotX, y: shotY } = toScreenCoords(action.x, action.y, W, H);
      this.spawnFireFlash(shotX, shotY, parseColor(player.color), minDim);
      this.playSound("tr-fire", 0.3);

      const hit = resolveFireHit(this.targets, shotX, shotY, player.id, this.scores);
      if (hit) {
        this.handleTargetHit(hit.target as TargetEntity, player, hit.delta, hit.newScore);
      }
    }

    // 3. Update active targets and expire timed-out targets
    this.updateTargets(delta);

    // 4. Spawn new targets within active cap
    this.spawnCooldownMs -= delta;
    if (this.spawnCooldownMs <= 0 && this.targets.length < MAX_ACTIVE_TARGETS) {
      this.spawnTarget(W, H, minDim);
      const pace = this.remainingMs < 10_000 ? 0.78 : 1;
      this.spawnCooldownMs = Phaser.Math.Between(420, 760) * pace;
    }

    // 5. Render independent player reticles from InputAdapter pointers
    this.renderReticles(W, H, minDim);
  }

  private createHud(W: number, H: number): void {
    this.countdownBg = this.add.graphics().setDepth(40);
    this.countdownText = this.add
      .text(W / 2, 34, `${formatCountdownSeconds(this.remainingMs)}s`, {
        fontFamily: "Plus Jakarta Sans, Inter, sans-serif",
        fontSize: "28px",
        fontStyle: "bold",
        color: "#F8FAFC",
      })
      .setOrigin(0.5)
      .setDepth(41);

    this.legendText = this.add
      .text(
        W / 2,
        70,
        `Bullseye +${NORMAL_POINTS}   •   Gold Star +${BONUS_POINTS}   •   Hazard -${PENALTY_POINTS}`,
        {
          fontFamily: "Inter, sans-serif",
          fontSize: "13px",
          fontStyle: "600",
          color: "#CBD5E1",
          stroke: "#090D16",
          strokeThickness: 3,
        },
      )
      .setOrigin(0.5)
      .setDepth(41);

    for (const player of this.players) {
      const container = this.add.container(0, H - 36).setDepth(40);
      const bg = this.add.graphics();
      const label = this.add
        .text(-42, 0, player.name, {
          fontFamily: "Inter, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: player.color,
        })
        .setOrigin(0, 0.5);
      const scoreText = this.add
        .text(46, 0, "0", {
          fontFamily: "JetBrains Mono, monospace",
          fontSize: "20px",
          fontStyle: "bold",
          color: player.color,
        })
        .setOrigin(1, 0.5);

      container.add([bg, label, scoreText]);
      this.scoreBadges.set(player.id, { container, bg, label, scoreText });
    }

    this.updateCountdownHud();
  }

  private layoutScene(W: number, H: number): void {
    if (this.bgImage) {
      this.bgImage.setPosition(W / 2, H / 2);
      const scale = Math.max(W / this.bgImage.width, H / this.bgImage.height);
      this.bgImage.setScale(scale);
    }
    if (this.bgTint) {
      this.bgTint.setPosition(W / 2, H / 2).setSize(W, H);
    }
    if (this.countdownText && this.countdownBg) {
      this.countdownText.setPosition(W / 2, 34);
      this.countdownBg.clear();
      this.countdownBg.fillStyle(0x0e111b, 0.82);
      this.countdownBg.lineStyle(2, 0x334155, 0.9);
      this.countdownBg.fillRoundedRect(W / 2 - 54, 12, 108, 44, 14);
      this.countdownBg.strokeRoundedRect(W / 2 - 54, 12, 108, 44, 14);
    }
    if (this.legendText) {
      this.legendText.setPosition(W / 2, 70);
    }

    const count = this.players.length;
    if (count > 0) {
      const badgeW = Math.min(138, Math.max(104, (W - 48) / count - 12));
      const gap = 12;
      const totalW = count * badgeW + (count - 1) * gap;
      const startX = W / 2 - totalW / 2 + badgeW / 2;

      this.players.forEach((player, idx) => {
        const badge = this.scoreBadges.get(player.id);
        if (!badge) return;
        const cx = startX + idx * (badgeW + gap);
        badge.container.setPosition(cx, H - 36);
        badge.bg.clear();
        badge.bg.fillStyle(0x0e111b, 0.84);
        badge.bg.lineStyle(2, parseColor(player.color), 0.9);
        badge.bg.fillRoundedRect(-badgeW / 2, -22, badgeW, 44, 12);
        badge.bg.strokeRoundedRect(-badgeW / 2, -22, badgeW, 44, 12);
        badge.label.setPosition(-badgeW / 2 + 12, 0);
        badge.scoreText.setPosition(badgeW / 2 - 12, 0);
      });
    }

    if (this.endBanner) {
      this.endBanner.setPosition(W / 2, H / 2);
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (this.isShutDown) return;
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private updateCountdownHud(): void {
    if (!this.countdownText) return;
    const sec = formatCountdownSeconds(this.remainingMs);
    if (sec === this.lastCountdownSec) return;

    this.lastCountdownSec = sec;
    this.countdownText.setText(`${sec}s`);
    this.countdownText.setColor(sec <= 3 ? "#F87171" : "#F8FAFC");

    if (sec > 0 && sec <= 3) {
      this.playSound("tr-tick", 0.35);
    }
  }

  private pickCategory(): TargetCategory {
    const roll = Math.random();
    if (roll < 0.16) return "bonus";
    if (roll < 0.38) return "penalty";
    return "normal";
  }

  private spawnTarget(W: number, H: number, minDim: number): void {
    const category = this.pickCategory();
    const radius =
      category === "bonus"
        ? minDim * 0.045
        : category === "penalty"
          ? minDim * 0.054
          : minDim * 0.058;

    const maxLifeMs =
      category === "bonus"
        ? Phaser.Math.Between(1600, 2200)
        : category === "penalty"
          ? Phaser.Math.Between(2200, 3000)
          : Phaser.Math.Between(2400, 3200);

    const marginX = Math.max(radius * 1.4, W * 0.08);
    const minY = Math.max(105, H * 0.16);
    const maxY = Math.min(H - 90, H * 0.86);
    const safeMinY = Math.min(minY, maxY - 10);

    let bestX = W / 2;
    let bestY = H / 2;
    let bestClearance = -1;

    // Sample candidate positions to avoid overlapping existing targets
    for (let attempt = 0; attempt < 12; attempt++) {
      const cx = Phaser.Math.FloatBetween(marginX, Math.max(marginX + 1, W - marginX));
      const cy = Phaser.Math.FloatBetween(safeMinY, Math.max(safeMinY + 1, maxY));

      let minDist = Number.POSITIVE_INFINITY;
      for (const existing of this.targets) {
        if (existing.hit || existing.expired) continue;
        const dist = Math.hypot(cx - existing.x, cy - existing.y) - (radius + existing.radius);
        if (dist < minDist) minDist = dist;
      }

      if (minDist >= radius * 0.45) {
        bestX = cx;
        bestY = cy;
        break;
      }
      if (minDist > bestClearance) {
        bestClearance = minDist;
        bestX = cx;
        bestY = cy;
      }
    }

    const id = this.nextTargetId++;
    const renderOrder = id;
    const textureKey = `tr-target-${category}`;
    const displaySize = radius * 2.15;

    const sprite = this.add
      .image(bestX, bestY, textureKey)
      .setDepth(10 + (renderOrder % 20))
      .setDisplaySize(displaySize * 0.3, displaySize * 0.3)
      .setAlpha(0);

    this.tweens.add({
      targets: sprite,
      displayWidth: displaySize,
      displayHeight: displaySize,
      alpha: 1,
      duration: 160,
      ease: "Back.Out",
    });

    this.targets.push({
      id,
      category,
      x: bestX,
      y: bestY,
      radius,
      remainingMs: maxLifeMs,
      maxLifeMs,
      renderOrder,
      hit: false,
      expired: false,
      sprite,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private updateTargets(delta: number): void {
    const active: TargetEntity[] = [];
    for (const target of this.targets) {
      if (target.hit) continue;

      target.remainingMs -= delta;
      if (target.remainingMs <= 0) {
        this.expireTarget(target);
        continue;
      }

      if (target.category === "bonus") {
        target.pulsePhase += delta * 0.008;
        const pulse = 1 + Math.sin(target.pulsePhase) * 0.06;
        const baseSize = target.radius * 2.15;
        target.sprite.setDisplaySize(baseSize * pulse, baseSize * pulse);
      }

      active.push(target);
    }
    this.targets = active;
  }

  private expireTarget(target: TargetEntity): void {
    target.expired = true;
    const missKey = `tr-target-${target.category}-miss`;
    if (this.textures.exists(missKey)) {
      target.sprite.setTexture(missKey);
    }
    this.tweens.add({
      targets: target.sprite,
      alpha: 0,
      y: target.y + 18,
      duration: 180,
      onComplete: () => target.sprite.destroy(),
    });
  }

  private handleTargetHit(
    target: TargetEntity,
    player: ScenePlayer,
    delta: number,
    newScore: number,
  ): void {
    const badge = this.scoreBadges.get(player.id);
    if (badge) {
      badge.scoreText.setText(`${newScore}`);
    }

    if (target.category === "bonus") {
      this.playSound("tr-bonus", 0.5);
      this.spawnScorePopup(target.x, target.y, `+${delta}`, "#FACC15");
    } else if (target.category === "penalty") {
      this.playSound("tr-penalty", 0.5);
      this.cameras.main.shake(150, 0.006);
      this.spawnScorePopup(target.x, target.y, `${delta}`, "#FF5A5F");
    } else {
      this.playSound("tr-hit", 0.45);
      this.spawnScorePopup(target.x, target.y, `+${delta}`, player.color);
    }

    const hitKey = `tr-target-${target.category}-hit`;
    if (this.textures.exists(hitKey)) {
      target.sprite.setTexture(hitKey);
    }

    this.tweens.add({
      targets: target.sprite,
      alpha: 0,
      displayWidth: target.sprite.displayWidth * 1.25,
      displayHeight: target.sprite.displayHeight * 1.25,
      duration: 180,
      ease: "Cubic.Out",
      onComplete: () => target.sprite.destroy(),
    });
  }

  private spawnFireFlash(x: number, y: number, color: number, minDim: number): void {
    if (!this.textures.exists("tr-fire-flash")) return;
    const flash = this.add.image(x, y, "tr-fire-flash").setDepth(32).setTint(color);
    const size = minDim * 0.1;
    flash.setDisplaySize(size, size);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      displayWidth: size * 1.5,
      displayHeight: size * 1.5,
      duration: 140,
      onComplete: () => flash.destroy(),
    });
  }

  private spawnScorePopup(x: number, y: number, text: string, color: string): void {
    const popup = this.add
      .text(x, y, text, {
        fontFamily: "JetBrains Mono, monospace",
        fontSize: "24px",
        fontStyle: "bold",
        color,
        stroke: "#090D16",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(36);

    this.tweens.add({
      targets: popup,
      y: y - 46,
      alpha: 0,
      duration: 600,
      ease: "Cubic.Out",
      onComplete: () => popup.destroy(),
    });
  }

  private renderReticles(W: number, H: number, minDim: number): void {
    if (!this.reticleGraphics) return;
    this.reticleGraphics.clear();

    const radius = Math.max(14, minDim * 0.022);
    const outer = radius * 1.55;
    const inner = radius * 0.45;

    for (const player of this.players) {
      const ptr = inputAdapter.getPointer(player.id);
      if (!ptr || !isValidNormalizedCoord(ptr.x, ptr.y)) continue;

      const { x, y } = toScreenCoords(ptr.x, ptr.y, W, H);
      const alpha = inputAdapter.isStale(player.id) ? 0.3 : 0.95;
      const color = parseColor(player.color);

      this.reticleGraphics.lineStyle(3, color, alpha);
      this.reticleGraphics.strokeCircle(x, y, radius);
      this.reticleGraphics.lineBetween(x - outer, y, x - inner, y);
      this.reticleGraphics.lineBetween(x + inner, y, x + outer, y);
      this.reticleGraphics.lineBetween(x, y - outer, x, y - inner);
      this.reticleGraphics.lineBetween(x, y + inner, x, y + outer);
      this.reticleGraphics.fillStyle(color, alpha);
      this.reticleGraphics.fillCircle(x, y, 3);
    }
  }

  private playSound(key: string, volume: number): void {
    if (this.isShutDown || !this.sound || this.sound.locked) return;
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume });
    }
  }

  private finishRound(): void {
    if (this.roundFinished || this.isShutDown) return;
    this.roundFinished = true;

    if (this.countdownText) {
      this.countdownText.setText("0s");
      this.countdownText.setColor("#F87171");
    }

    for (const target of this.targets) {
      target.sprite.destroy();
    }
    this.targets = [];

    this.playSound("tr-round-end", 0.5);

    const { width: W, height: H } = this.scale;
    this.endBanner = this.add
      .text(W / 2, H / 2, "TIME'S UP!", {
        fontFamily: "Plus Jakarta Sans, Inter, sans-serif",
        fontSize: "48px",
        fontStyle: "bold",
        color: "#F8FAFC",
        stroke: "#090D16",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(45);

    const finalScores = buildFinalScores(this.players, this.scores);
    this.endRound(finalScores);
  }

  private handleShutdown(): void {
    this.isShutDown = true;
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.tweens.killAll();

    for (const target of this.targets) {
      target.sprite.destroy();
    }
    this.targets = [];
    this.scoreBadges.clear();
  }
}
