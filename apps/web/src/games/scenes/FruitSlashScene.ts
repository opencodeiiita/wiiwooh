import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import { GameScene } from "./GameScene";

export const FRUIT_TYPES = [1, 2, 3, 4, 5] as const;
export type FruitType = (typeof FRUIT_TYPES)[number];

export const FRUIT_POINTS = 10;
export const BOMB_PENALTY = 15;
export const DEFAULT_SWING_STRENGTH = 0.7;

const SLASH_DURATION_MS = 220;
const POPUP_DURATION_MS = 650;
const BOMB_SPAWN_CHANCE = 0.22;

export type TargetKind = "fruit" | "bomb";

export interface ActiveTargetState {
  id: number;
  kind: TargetKind;
  fruitType?: FruitType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rotation: number;
  vr: number;
  radius: number;
  sliced: boolean;
}

export interface SwingSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
}

export interface SwingHitResult {
  target: ActiveTargetState;
  delta: number;
  newScore: number;
}

interface TargetEntity extends ActiveTargetState {
  sprite: Phaser.GameObjects.Image;
}

interface SlicedHalfEntity {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  gravity: number;
  vr: number;
  lifeMs: number;
  maxLifeMs: number;
}

interface SlashEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
}

interface ScoreBadge {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
}

/** Clamps normalized pointer coordinates [-1, 1] and maps them to screen pixels. */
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

/** Computes a screen-space slash segment centered on (px, py) scaled by minDim and strength. */
export function computeSwingSegment(
  px: number,
  py: number,
  angle: number,
  strength: number,
  minDim: number,
): SwingSegment {
  const safeAngle = Number.isFinite(angle) ? angle : 0;
  const safeStrength = Number.isFinite(strength)
    ? Math.max(0, Math.min(1, strength))
    : DEFAULT_SWING_STRENGTH;
  const safeDim = Number.isFinite(minDim) && minDim > 0 ? minDim : 720;

  const halfLen = safeDim * (0.08 + 0.13 * safeStrength);
  const dx = Math.cos(safeAngle) * halfLen;
  const dy = Math.sin(safeAngle) * halfLen;
  const thickness = safeDim * 0.012;

  return {
    x1: px - dx,
    y1: py - dy,
    x2: px + dx,
    y2: py + dy,
    thickness,
  };
}

/** Returns true when a circle at (cx, cy) with radius r intersects line segment (x1, y1)-(x2, y2). */
export function segmentCircleIntersects(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(y1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(y2) ||
    !Number.isFinite(cx) ||
    !Number.isFinite(cy) ||
    !Number.isFinite(r) ||
    r < 0
  ) {
    return false;
  }

  const abx = x2 - x1;
  const aby = y2 - y1;
  const lenSq = abx * abx + aby * aby;

  let closestX = x1;
  let closestY = y1;
  if (lenSq > 0) {
    const t = Math.max(0, Math.min(1, ((cx - x1) * abx + (cy - y1) * aby) / lenSq));
    closestX = x1 + t * abx;
    closestY = y1 + t * aby;
  }

  const distX = cx - closestX;
  const distY = cy - closestY;
  return distX * distX + distY * distY <= r * r;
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
 * Resolves all targets hit by a single swing for a given player.
 * Marks hit targets as sliced immediately to prevent duplicate scoring.
 */
export function resolveSwingHits<T extends ActiveTargetState>(
  targets: readonly T[],
  segment: SwingSegment,
  playerId: string,
  scores: Map<string, number>,
): SwingHitResult[] {
  const hits: SwingHitResult[] = [];
  for (const target of targets) {
    if (target.sliced) continue;
    const hitRadius = target.radius + segment.thickness;
    if (
      !segmentCircleIntersects(
        segment.x1,
        segment.y1,
        segment.x2,
        segment.y2,
        target.x,
        target.y,
        hitRadius,
      )
    ) {
      continue;
    }

    target.sliced = true;
    const delta = target.kind === "bomb" ? -BOMB_PENALTY : FRUIT_POINTS;
    const current = scores.get(playerId) ?? 0;
    const newScore = applyScoreDelta(current, delta);
    scores.set(playerId, newScore);
    hits.push({ target, delta, newScore });
  }
  return hits;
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

export class FruitSlashScene extends GameScene {
  private bgImage: Phaser.GameObjects.Image | null = null;
  private bgTint: Phaser.GameObjects.Rectangle | null = null;
  private fxGraphics: Phaser.GameObjects.Graphics | null = null;
  private countdownBg: Phaser.GameObjects.Graphics | null = null;
  private countdownText: Phaser.GameObjects.Text | null = null;
  private endBanner: Phaser.GameObjects.Text | null = null;

  private targets: TargetEntity[] = [];
  private slicedHalves: SlicedHalfEntity[] = [];
  private slashEffects: SlashEffect[] = [];
  private scores = new Map<string, number>();
  private scoreBadges = new Map<string, ScoreBadge>();

  private remainingMs = 0;
  private spawnCooldownMs = 0;
  private lastCountdownSec = -1;
  private nextTargetId = 1;
  private roundFinished = false;
  private isShutDown = false;

  constructor() {
    super("FruitSlash");
  }

  override init(): void {
    super.init();
    this.targets = [];
    this.slicedHalves = [];
    this.slashEffects = [];
    this.scores = new Map();
    this.scoreBadges = new Map();
    this.remainingMs = Math.max(0, this.durationMs);
    this.spawnCooldownMs = 150;
    this.lastCountdownSec = -1;
    this.nextTargetId = 1;
    this.roundFinished = false;
    this.isShutDown = false;
    this.bgImage = null;
    this.bgTint = null;
    this.fxGraphics = null;
    this.countdownBg = null;
    this.countdownText = null;
    this.endBanner = null;
  }

  preload(): void {
    if (!this.textures.exists("fs-background")) {
      this.load.image("fs-background", "/assets/fruit-slash/background.png");
    }
    for (const id of FRUIT_TYPES) {
      const baseKey = `fs-fruit-${id}`;
      const leftKey = `fs-fruit-${id}-left`;
      const rightKey = `fs-fruit-${id}-right`;
      if (!this.textures.exists(baseKey)) {
        this.load.image(baseKey, `/assets/fruit-slash/sprites/fruit-${id}.png`);
      }
      if (!this.textures.exists(leftKey)) {
        this.load.image(leftKey, `/assets/fruit-slash/sprites/fruit-${id}-left.png`);
      }
      if (!this.textures.exists(rightKey)) {
        this.load.image(rightKey, `/assets/fruit-slash/sprites/fruit-${id}-right.png`);
      }
    }
    if (!this.textures.exists("fs-bomb")) {
      this.load.image("fs-bomb", "/assets/fruit-slash/sprites/bomb.png");
    }
    if (!this.textures.exists("fs-explosion")) {
      this.load.image("fs-explosion", "/assets/fruit-slash/sprites/explosion.png");
    }
    if (!this.textures.exists("fs-slash-trail")) {
      this.load.image("fs-slash-trail", "/assets/fruit-slash/sprites/slash-trail.png");
    }

    const audioFiles: Array<[string, string]> = [
      ["fs-slice", "/assets/fruit-slash/audio/slice.ogg"],
      ["fs-bomb", "/assets/fruit-slash/audio/bomb.ogg"],
      ["fs-miss", "/assets/fruit-slash/audio/miss.ogg"],
      ["fs-tick", "/assets/fruit-slash/audio/tick.ogg"],
      ["fs-round-end", "/assets/fruit-slash/audio/round-end.ogg"],
    ];
    for (const [key, path] of audioFiles) {
      if (!this.cache.audio.exists(key)) {
        this.load.audio(key, path);
      }
    }
  }

  create(): void {
    const { width: W, height: H } = this.scale;

    if (this.textures.exists("fs-background")) {
      this.bgImage = this.add.image(W / 2, H / 2, "fs-background").setDepth(0);
    }
    this.bgTint = this.add.rectangle(W / 2, H / 2, W, H, 0x090d16, 0.24).setDepth(1);
    this.fxGraphics = this.add.graphics().setDepth(15);

    for (const player of this.players) {
      this.scores.set(player.id, 0);
    }

    this.createHud(W, H);
    this.layoutScene(W, H);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    // Clear any leftover actions queued before scene creation
    inputAdapter.drainActions();

    if (this.remainingMs <= 0) {
      this.finishRound();
    }
  }

  override update(_time: number, delta: number): void {
    if (this.isShutDown || this.roundFinished) return;

    const { width: W, height: H } = this.scale;
    const minDim = Math.min(W, H);
    const dtSec = Math.min(Math.max(delta, 0), 100) / 1000;

    // 1. Update countdown timer
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    this.updateCountdownHud();

    if (this.remainingMs <= 0) {
      this.finishRound();
      return;
    }

    // 2. Process swing actions from InputAdapter
    const actions = inputAdapter.drainActions();
    for (const action of actions) {
      if (action.kind !== "swing") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;

      const ptr = inputAdapter.getPointer(player.id);
      const screenPos = ptr
        ? toScreenCoords(ptr.x, ptr.y, W, H)
        : toScreenCoords(0, 0, W, H);
      const segment = computeSwingSegment(
        screenPos.x,
        screenPos.y,
        action.angle,
        action.strength,
        minDim,
      );

      this.addSlashVisual(segment, parseColor(player.color), action.angle, minDim);

      const hits = resolveSwingHits(this.targets, segment, player.id, this.scores);
      for (const hit of hits) {
        const entity = hit.target as TargetEntity;
        this.handleTargetHit(entity, player, hit.delta, hit.newScore, minDim);
      }
    }

    // 3. Spawn new waves
    this.spawnCooldownMs -= delta;
    if (this.spawnCooldownMs <= 0) {
      this.spawnWave(W, H, minDim);
      const urgency = this.remainingMs < 10_000 ? 0.8 : 1;
      this.spawnCooldownMs = Phaser.Math.Between(650, 1100) * urgency;
    }

    // 4. Update active targets
    this.updateTargets(dtSec, W, H);

    // 5. Update sliced fruit halves
    this.updateSlicedHalves(dtSec, H);

    // 6. Redraw slash lines and player crosshairs
    this.renderEffectsAndPointers(delta, W, H, minDim);
  }

  private createHud(W: number, H: number): void {
    this.countdownBg = this.add.graphics().setDepth(30);
    this.countdownText = this.add
      .text(W / 2, 34, `${formatCountdownSeconds(this.remainingMs)}s`, {
        fontFamily: "Plus Jakarta Sans, Inter, sans-serif",
        fontSize: "28px",
        fontStyle: "bold",
        color: "#F8FAFC",
      })
      .setOrigin(0.5)
      .setDepth(31);

    for (const player of this.players) {
      const container = this.add.container(0, H - 40).setDepth(30);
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
      this.countdownBg.fillStyle(0x0e111b, 0.8);
      this.countdownBg.lineStyle(2, 0x334155, 0.9);
      this.countdownBg.fillRoundedRect(W / 2 - 54, 12, 108, 44, 14);
      this.countdownBg.strokeRoundedRect(W / 2 - 54, 12, 108, 44, 14);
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
      this.playSound("fs-tick", 0.35);
    }
  }

  private spawnWave(W: number, H: number, minDim: number): void {
    const count = Phaser.Math.Between(1, 3);
    for (let i = 0; i < count; i++) {
      const isBomb = Math.random() < BOMB_SPAWN_CHANCE;
      const radius = minDim * (isBomb ? 0.048 : 0.054);
      const fromSide = Math.random() < 0.18;

      let x: number;
      let y: number;
      let vx: number;
      let vy: number;
      const gravity = H * 0.92;

      if (fromSide) {
        const fromLeft = Math.random() < 0.5;
        x = fromLeft ? -radius : W + radius;
        y = Phaser.Math.FloatBetween(H * 0.48, H * 0.78);
        vx = (fromLeft ? 1 : -1) * Phaser.Math.FloatBetween(W * 0.28, W * 0.46);
        vy = -Phaser.Math.FloatBetween(H * 0.52, H * 0.72);
      } else {
        x = Phaser.Math.FloatBetween(W * 0.14, W * 0.86);
        y = H + radius * 1.1;
        const centerPull = (W / 2 - x) * Phaser.Math.FloatBetween(0.25, 0.55);
        vx = centerPull + Phaser.Math.FloatBetween(-W * 0.08, W * 0.08);
        vy = -Phaser.Math.FloatBetween(H * 0.88, H * 1.14);
      }

      const fruitType = isBomb
        ? undefined
        : FRUIT_TYPES[Phaser.Math.Between(0, FRUIT_TYPES.length - 1)];
      const textureKey = isBomb ? "fs-bomb" : `fs-fruit-${fruitType}`;
      const sprite = this.add.image(x, y, textureKey).setDepth(10);
      const displaySize = radius * 2.4;
      sprite.setDisplaySize(displaySize, displaySize);

      this.targets.push({
        id: this.nextTargetId++,
        kind: isBomb ? "bomb" : "fruit",
        fruitType,
        x,
        y,
        vx,
        vy,
        gravity,
        rotation: Phaser.Math.FloatBetween(-0.5, 0.5),
        vr: Phaser.Math.FloatBetween(-3.2, 3.2),
        radius,
        sliced: false,
        sprite,
      });
    }
  }

  private updateTargets(dtSec: number, W: number, H: number): void {
    const remaining: TargetEntity[] = [];
    for (const target of this.targets) {
      if (target.sliced) {
        target.sprite.destroy();
        continue;
      }

      target.x += target.vx * dtSec;
      target.y += target.vy * dtSec;
      target.vy += target.gravity * dtSec;
      target.rotation += target.vr * dtSec;

      target.sprite.setPosition(target.x, target.y);
      target.sprite.setRotation(target.rotation);

      const offBottom = target.y > H + target.radius * 2.6 && target.vy > 0;
      const offSide = target.x < -target.radius * 3 || target.x > W + target.radius * 3;
      if (offBottom || offSide) {
        if (target.kind === "fruit" && offBottom) {
          this.playSound("fs-miss", 0.16);
        }
        target.sprite.destroy();
        continue;
      }

      remaining.push(target);
    }
    this.targets = remaining;
  }

  private updateSlicedHalves(dtSec: number, H: number): void {
    const remaining: SlicedHalfEntity[] = [];
    for (const half of this.slicedHalves) {
      half.lifeMs -= dtSec * 1000;
      if (half.lifeMs <= 0 || half.sprite.y > H + 180) {
        half.sprite.destroy();
        continue;
      }

      half.sprite.x += half.vx * dtSec;
      half.sprite.y += half.vy * dtSec;
      half.vy += half.gravity * dtSec;
      half.sprite.rotation += half.vr * dtSec;
      half.sprite.setAlpha(Math.max(0, half.lifeMs / half.maxLifeMs));
      remaining.push(half);
    }
    this.slicedHalves = remaining;
  }

  private handleTargetHit(
    target: TargetEntity,
    player: ScenePlayer,
    delta: number,
    newScore: number,
    minDim: number,
  ): void {
    const badge = this.scoreBadges.get(player.id);
    if (badge) {
      badge.scoreText.setText(`${newScore}`);
    }

    if (target.kind === "bomb") {
      this.playSound("fs-bomb", 0.55);
      this.cameras.main.shake(180, 0.008);
      this.spawnExplosion(target.x, target.y, minDim);
      this.spawnScorePopup(target.x, target.y, `${delta}`, "#FF5A5F");
    } else {
      this.playSound("fs-slice", 0.45);
      if (target.fruitType) {
        this.spawnFruitHalves(target, target.fruitType, minDim);
      }
      this.spawnScorePopup(target.x, target.y, `+${delta}`, player.color);
    }

    target.sprite.destroy();
  }

  private spawnFruitHalves(target: TargetEntity, fruitType: FruitType, minDim: number): void {
    const displaySize = target.radius * 2.4;
    const sepSpeed = minDim * 0.22;
    const halfConfigs: Array<[string, number, number]> = [
      [`fs-fruit-${fruitType}-left`, -sepSpeed, -2.8],
      [`fs-fruit-${fruitType}-right`, sepSpeed, 2.8],
    ];

    for (const [key, vxOffset, vr] of halfConfigs) {
      if (!this.textures.exists(key)) continue;
      const sprite = this.add
        .image(target.x, target.y, key)
        .setDepth(11)
        .setRotation(target.rotation);
      sprite.setDisplaySize(displaySize, displaySize);
      this.slicedHalves.push({
        sprite,
        vx: target.vx + vxOffset,
        vy: Math.min(target.vy, 0) - minDim * 0.08,
        gravity: target.gravity,
        vr,
        lifeMs: 850,
        maxLifeMs: 850,
      });
    }
  }

  private spawnExplosion(x: number, y: number, minDim: number): void {
    if (!this.textures.exists("fs-explosion")) return;
    const boom = this.add.image(x, y, "fs-explosion").setDepth(22);
    const size = minDim * 0.22;
    boom.setDisplaySize(size * 0.6, size * 0.6);
    this.tweens.add({
      targets: boom,
      displayWidth: size * 1.45,
      displayHeight: size * 1.45,
      alpha: 0,
      duration: 380,
      ease: "Cubic.Out",
      onComplete: () => boom.destroy(),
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
      .setDepth(25);

    this.tweens.add({
      targets: popup,
      y: y - 48,
      alpha: 0,
      duration: POPUP_DURATION_MS,
      ease: "Cubic.Out",
      onComplete: () => popup.destroy(),
    });
  }

  private addSlashVisual(
    segment: SwingSegment,
    color: number,
    angle: number,
    minDim: number,
  ): void {
    this.slashEffects.push({
      x1: segment.x1,
      y1: segment.y1,
      x2: segment.x2,
      y2: segment.y2,
      color,
      lifeMs: SLASH_DURATION_MS,
      maxLifeMs: SLASH_DURATION_MS,
    });

    if (this.textures.exists("fs-slash-trail")) {
      const cx = (segment.x1 + segment.x2) / 2;
      const cy = (segment.y1 + segment.y2) / 2;
      const spark = this.add
        .image(cx, cy, "fs-slash-trail")
        .setDepth(16)
        .setRotation(angle)
        .setTint(color);
      const size = minDim * 0.14;
      spark.setDisplaySize(size, size);
      this.tweens.add({
        targets: spark,
        alpha: 0,
        scaleX: spark.scaleX * 1.3,
        scaleY: spark.scaleY * 1.3,
        duration: SLASH_DURATION_MS,
        onComplete: () => spark.destroy(),
      });
    }
  }

  private renderEffectsAndPointers(delta: number, W: number, H: number, minDim: number): void {
    if (!this.fxGraphics) return;
    this.fxGraphics.clear();

    // Active slash lines
    const activeSlashes: SlashEffect[] = [];
    for (const fx of this.slashEffects) {
      fx.lifeMs -= delta;
      if (fx.lifeMs <= 0) continue;
      const alpha = fx.lifeMs / fx.maxLifeMs;
      this.fxGraphics.lineStyle(10, fx.color, alpha * 0.35);
      this.fxGraphics.lineBetween(fx.x1, fx.y1, fx.x2, fx.y2);
      this.fxGraphics.lineStyle(4, 0xffffff, alpha * 0.9);
      this.fxGraphics.lineBetween(fx.x1, fx.y1, fx.x2, fx.y2);
      activeSlashes.push(fx);
    }
    this.slashEffects = activeSlashes;

    // Player crosshairs
    const ringRadius = Math.max(12, minDim * 0.02);
    const armOuter = ringRadius * 1.5;
    const armInner = ringRadius * 0.5;

    for (const player of this.players) {
      const ptr = inputAdapter.getPointer(player.id);
      if (!ptr) continue;
      const { x, y } = toScreenCoords(ptr.x, ptr.y, W, H);
      const alpha = inputAdapter.isStale(player.id) ? 0.3 : 0.95;
      const color = parseColor(player.color);

      this.fxGraphics.lineStyle(3, color, alpha);
      this.fxGraphics.strokeCircle(x, y, ringRadius);
      this.fxGraphics.lineBetween(x - armOuter, y, x - armInner, y);
      this.fxGraphics.lineBetween(x + armInner, y, x + armOuter, y);
      this.fxGraphics.lineBetween(x, y - armOuter, x, y - armInner);
      this.fxGraphics.lineBetween(x, y + armInner, x, y + armOuter);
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

    this.playSound("fs-round-end", 0.5);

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
      .setDepth(40);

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

    for (const half of this.slicedHalves) {
      half.sprite.destroy();
    }
    this.slicedHalves = [];
    this.slashEffects = [];
    this.scoreBadges.clear();
  }
}
