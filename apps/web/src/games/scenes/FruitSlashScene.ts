import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import { GameScene } from "./GameScene";
import type { ScenePlayer, SceneScore } from "../types";

export type Point2D = { x: number; y: number };
export type SlashSegment = { x1: number; y1: number; x2: number; y2: number };

const FRUIT_IDS = [1, 2, 3, 4, 5] as const;
type FruitId = (typeof FRUIT_IDS)[number];

const FRUIT_JUICE_COLORS: Record<FruitId, number> = {
  1: 0xe53935, // apple
  2: 0x9ccc65, // pear
  3: 0xfdd835, // lemon
  4: 0xfb8c00, // orange
  5: 0xff8a80, // peach
};

const POINTS_PER_FRUIT = 10;
const COMBO_BONUS_PER_EXTRA = 5;
const BOMB_PENALTY = 25;
const MIN_SCORE = -100_000;
const MAX_SCORE = 100_000;

const ASSET_BASE = "/assets/fruit-slash";
const FONT_SANS = '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

type TargetKind = "fruit" | "bomb";

type ActiveTarget = {
  kind: TargetKind;
  fruitId: FruitId | null;
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  spin: number;
  radius: number;
  sliced: boolean;
};

type SlicedHalf = {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  spin: number;
  lifeMs: number;
  maxLifeMs: number;
};

type SlashTrail = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
};

type JuiceDrop = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
};

type ScoreHudEntry = {
  playerId: string;
  bg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
  color: string;
  colorNum: number;
  lastScore: number;
};

type CursorTag = {
  playerId: string;
  label: Phaser.GameObjects.Text;
};

export function clampScore(score: number): number {
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(score)));
}

export function toScreenPoint(nx: number, ny: number, width: number, height: number): Point2D {
  const cx = Math.max(-1, Math.min(1, nx));
  const cy = Math.max(-1, Math.min(1, ny));
  return {
    x: ((cx + 1) / 2) * width,
    y: ((cy + 1) / 2) * height,
  };
}

export function computeSlashSegment(
  px: number,
  py: number,
  angle: number,
  strength: number,
  scale = 1,
): SlashSegment {
  const s = Math.max(0.25, Math.min(1, strength));
  const halfLen = (85 + 115 * s) * scale;
  const dx = Math.cos(angle) * halfLen;
  const dy = Math.sin(angle) * halfLen;
  return { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy };
}

export function segmentCircleHit(
  cx: number,
  cy: number,
  radius: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  const segX = x2 - x1;
  const segY = y2 - y1;
  const lenSq = segX * segX + segY * segY;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((cx - x1) * segX + (cy - y1) * segY) / lenSq));
  }
  const nearX = x1 + t * segX;
  const nearY = y1 + t * segY;
  const dx = cx - nearX;
  const dy = cy - nearY;
  return dx * dx + dy * dy <= radius * radius;
}

export function computeSwingScoreDelta(fruitHits: number, bombHits: number): number {
  const fruitPoints =
    fruitHits > 0 ? fruitHits * POINTS_PER_FRUIT + (fruitHits - 1) * COMBO_BONUS_PER_EXTRA : 0;
  return fruitPoints - bombHits * BOMB_PENALTY;
}

export function buildFinalScores(
  players: readonly ScenePlayer[],
  scoreMap: ReadonlyMap<string, number>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: clampScore(scoreMap.get(p.id) ?? 0),
  }));
}

export class FruitSlashScene extends GameScene {
  private bg: Phaser.GameObjects.Image | null = null;
  private vignette: Phaser.GameObjects.Graphics | null = null;
  private bombGlowLayer: Phaser.GameObjects.Graphics | null = null;
  private fxLayer: Phaser.GameObjects.Graphics | null = null;
  private cursorLayer: Phaser.GameObjects.Graphics | null = null;

  private timerBg: Phaser.GameObjects.Graphics | null = null;
  private timerText: Phaser.GameObjects.Text | null = null;
  private endBanner: Phaser.GameObjects.Text | null = null;

  private scoreMap = new Map<string, number>();
  private hudEntries: ScoreHudEntry[] = [];
  private cursorTags: CursorTag[] = [];

  private targets: ActiveTarget[] = [];
  private halves: SlicedHalf[] = [];
  private trails: SlashTrail[] = [];
  private droplets: JuiceDrop[] = [];

  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private initialSpawnTimer: Phaser.Time.TimerEvent | null = null;

  private remainingMs = 0;
  private lastTickSecond = -1;
  private waveCount = 0;
  private finished = false;
  private hudSignature = "";

  constructor() {
    super("FruitSlash");
  }

  override init(): void {
    super.init();
    this.scoreMap.clear();
    this.hudEntries = [];
    this.cursorTags = [];
    this.targets = [];
    this.halves = [];
    this.trails = [];
    this.droplets = [];
    this.spawnTimer = null;
    this.initialSpawnTimer = null;
    this.waveCount = 0;
    this.finished = false;
    this.hudSignature = "";
    this.lastTickSecond = -1;
  }

  preload(): void {
    this.loadImageOnce("fs-bg", `${ASSET_BASE}/background.png`);
    for (const id of FRUIT_IDS) {
      this.loadImageOnce(`fs-fruit-${id}`, `${ASSET_BASE}/sprites/fruit-${id}.png`);
      this.loadImageOnce(`fs-fruit-${id}-left`, `${ASSET_BASE}/sprites/fruit-${id}-left.png`);
      this.loadImageOnce(`fs-fruit-${id}-right`, `${ASSET_BASE}/sprites/fruit-${id}-right.png`);
    }
    this.loadImageOnce("fs-bomb", `${ASSET_BASE}/sprites/bomb.png`);
    this.loadImageOnce("fs-explosion", `${ASSET_BASE}/sprites/explosion.png`);
    this.loadImageOnce("fs-spark", `${ASSET_BASE}/sprites/slash-trail.png`);

    this.loadAudioOnce("fs-sfx-slice", `${ASSET_BASE}/audio/slice.ogg`);
    this.loadAudioOnce("fs-sfx-bomb", `${ASSET_BASE}/audio/bomb.ogg`);
    this.loadAudioOnce("fs-sfx-miss", `${ASSET_BASE}/audio/miss.ogg`);
    this.loadAudioOnce("fs-sfx-tick", `${ASSET_BASE}/audio/tick.ogg`);
    this.loadAudioOnce("fs-sfx-round-end", `${ASSET_BASE}/audio/round-end.ogg`);
  }

  create(): void {
    this.remainingMs = this.durationMs;
    this.lastTickSecond = Math.ceil(this.remainingMs / 1000);

    // Clear stale input actions left over from before this scene started
    inputAdapter.drainActions();

    this.bg = this.add.image(0, 0, "fs-bg").setDepth(0);
    this.vignette = this.add.graphics().setDepth(1);
    this.bombGlowLayer = this.add.graphics().setDepth(9);
    this.fxLayer = this.add.graphics().setDepth(20);
    this.cursorLayer = this.add.graphics().setDepth(30);

    this.timerBg = this.add.graphics().setDepth(40);
    this.timerText = this.add
      .text(0, 0, this.formatCountdown(this.remainingMs), {
        fontFamily: FONT_MONO,
        fontSize: "24px",
        fontStyle: "bold",
        color: "#F2F4F8",
      })
      .setOrigin(0.5)
      .setDepth(41);

    this.syncPlayersHud();
    this.layout();

    this.scale.on("resize", this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    this.initialSpawnTimer = this.time.delayedCall(150, () => {
      if (!this.finished) this.spawnWave();
    });

    const intervalMs = Math.max(760, 1080 - Math.max(0, this.players.length - 1) * 90);
    this.spawnTimer = this.time.addEvent({
      delay: intervalMs,
      loop: true,
      callback: () => {
        if (!this.finished) this.spawnWave();
      },
    });
  }

  override update(_time: number, delta: number): void {
    if (this.hudSignature !== this.buildHudSignature()) {
      this.syncPlayersHud();
      this.layout();
    }

    if (!this.finished) {
      this.remainingMs = Math.max(0, this.remainingMs - delta);
      this.updateTimerDisplay();

      for (const action of inputAdapter.drainActions()) {
        if (action.kind === "swing") {
          this.handleSwing(action.playerId, action.angle, action.strength);
        }
      }

      if (this.remainingMs <= 0) {
        this.finishRound();
      }
    } else {
      inputAdapter.drainActions();
    }

    const dt = Math.min(delta, 50) / 1000;
    this.stepPhysics(dt);
    this.redrawEffects(delta);
    this.redrawCursors();
  }

  private loadImageOnce(key: string, url: string): void {
    if (!this.textures.exists(key)) this.load.image(key, url);
  }

  private loadAudioOnce(key: string, url: string): void {
    if (!this.cache.audio.exists(key)) this.load.audio(key, url);
  }

  private playSfx(key: string, volume = 0.7, rate = 1): void {
    if (!this.cache.audio.exists(key)) return;
    try {
      this.sound.play(key, { volume, rate });
    } catch {
      // Ignore audio failures when autoplay is locked or audio device is unavailable
    }
  }

  private get uiScale(): number {
    const { width: w, height: h } = this.scale;
    return Math.max(0.68, Math.min(1.15, Math.min(w / 1280, h / 720)));
  }

  private buildHudSignature(): string {
    return this.players.map((p) => `${p.id}:${p.name}:${p.color}`).join("|");
  }

  private syncPlayersHud(): void {
    for (const entry of this.hudEntries) {
      entry.bg.destroy();
      entry.nameText.destroy();
      entry.scoreText.destroy();
    }
    for (const tag of this.cursorTags) {
      tag.label.destroy();
    }
    this.hudEntries = [];
    this.cursorTags = [];

    for (const p of this.players) {
      if (!this.scoreMap.has(p.id)) this.scoreMap.set(p.id, 0);
      const score = this.scoreMap.get(p.id) ?? 0;
      const colorNum = Phaser.Display.Color.HexStringToColor(p.color).color;

      const bg = this.add.graphics().setDepth(40);
      const nameText = this.add
        .text(0, 0, p.name, {
          fontFamily: FONT_SANS,
          fontSize: "14px",
          fontStyle: "bold",
          color: p.color,
        })
        .setOrigin(0, 0.5)
        .setDepth(41);
      const scoreText = this.add
        .text(0, 0, `${score}`, {
          fontFamily: FONT_MONO,
          fontSize: "18px",
          fontStyle: "bold",
          color: "#F2F4F8",
        })
        .setOrigin(1, 0.5)
        .setDepth(41);

      this.hudEntries.push({
        playerId: p.id,
        bg,
        nameText,
        scoreText,
        color: p.color,
        colorNum,
        lastScore: score,
      });

      const label = this.add
        .text(0, 0, p.name, {
          fontFamily: FONT_MONO,
          fontSize: "12px",
          fontStyle: "bold",
          color: p.color,
          stroke: "#0E111B",
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(31)
        .setVisible(false);
      this.cursorTags.push({ playerId: p.id, label });
    }
    this.hudSignature = this.buildHudSignature();
  }

  private handleResize(): void {
    this.layout();
  }

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;

    if (this.bg && this.textures.exists("fs-bg")) {
      const tex = this.textures.get("fs-bg").getSourceImage() as { width: number; height: number };
      const cover = Math.max(w / Math.max(tex.width, 1), h / Math.max(tex.height, 1));
      this.bg.setPosition(w / 2, h / 2).setScale(cover);
    }

    if (this.vignette) {
      this.vignette.clear();
      this.vignette.fillStyle(0x0b0e17, 0.28);
      this.vignette.fillRect(0, h - Math.round(74 * s), w, Math.round(74 * s));
    }

    if (this.timerBg && this.timerText) {
      const pillW = Math.round(112 * s);
      const pillH = Math.round(44 * s);
      const tx = Math.round(w - 22 * s - pillW / 2);
      const ty = Math.round(36 * s);

      this.timerBg.clear();
      this.timerBg.fillStyle(0x0e111b, 0.88);
      this.timerBg.fillRoundedRect(tx - pillW / 2, ty - pillH / 2, pillW, pillH, 12);
      this.timerBg.lineStyle(2, this.remainingMs <= 3500 ? 0xe86a8e : 0x334066, 0.95);
      this.timerBg.strokeRoundedRect(tx - pillW / 2, ty - pillH / 2, pillW, pillH, 12);

      this.timerText.setPosition(tx, ty).setFontSize(`${Math.round(22 * s)}px`);
    }

    // Place 1-4 player score cards centered along the bottom HUD bar (zero overlap with DevMock top-left overlay)
    const count = this.hudEntries.length;
    const gap = Math.round(12 * s);
    const maxCardW =
      count > 0 ? Math.floor((w - 24 * s - Math.max(0, count - 1) * gap) / count) : 0;
    const cardW = Math.max(64, Math.min(Math.round(116 * s), maxCardW));
    const cardH = Math.round(42 * s);
    const totalW = count * cardW + Math.max(0, count - 1) * gap;
    const startX = (w - totalW) / 2;
    const barY = Math.round(h - 37 * s);

    for (let i = 0; i < count; i++) {
      const entry = this.hudEntries[i];
      const left = startX + i * (cardW + gap);
      const top = barY - cardH / 2;

      entry.bg.clear();
      entry.bg.fillStyle(0x0e111b, 0.9);
      entry.bg.fillRoundedRect(left, top, cardW, cardH, 10);
      entry.bg.lineStyle(2, entry.colorNum, 0.95);
      entry.bg.strokeRoundedRect(left, top, cardW, cardH, 10);
      entry.bg.fillStyle(entry.colorNum, 1);
      entry.bg.fillRoundedRect(left + 7, top + 8, 4, cardH - 16, 2);

      entry.nameText
        .setPosition(left + 18, barY)
        .setFontSize(`${Math.round(13 * s)}px`);
      entry.scoreText
        .setPosition(left + cardW - 12, barY)
        .setFontSize(`${Math.round(18 * s)}px`);
    }

    if (this.endBanner) {
      this.endBanner.setPosition(w / 2, h / 2);
    }
  }

  private formatCountdown(ms: number): string {
    const secs = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return mins > 0 ? `${mins}:${rem.toString().padStart(2, "0")}` : `${secs}s`;
  }

  private updateTimerDisplay(): void {
    const sec = Math.max(0, Math.ceil(this.remainingMs / 1000));
    if (this.timerText) {
      this.timerText.setText(this.formatCountdown(this.remainingMs));
      this.timerText.setColor(sec <= 3 ? "#E86A8E" : "#F2F4F8");
    }
    if (sec !== this.lastTickSecond) {
      this.lastTickSecond = sec;
      if (sec > 0 && sec <= 3) {
        this.playSfx("fs-sfx-tick", 0.65);
        this.layout();
      }
    }
  }

  private spawnWave(): void {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    this.waveCount += 1;

    // Keep active entity count reasonable while giving 1-4 players plenty of targets
    if (this.targets.length >= 10) return;

    const maxCount = this.players.length >= 3 ? 3 : 2;
    const count = Phaser.Math.Between(1, maxCount);
    const gravity = h * 0.92;
    let bombSpawned = false;

    for (let i = 0; i < count; i++) {
      const canBomb = this.waveCount > 1 && !bombSpawned;
      const isBomb = canBomb && Math.random() < 0.22;
      if (isBomb) bombSpawned = true;

      const x = Phaser.Math.FloatBetween(w * 0.16, w * 0.84);
      const y = h + 48 * s;

      // Aim horizontally toward center-ish zone so launches stay inside the playfield
      const targetPeakX = Phaser.Math.FloatBetween(w * 0.24, w * 0.76);
      const peakHeight = Phaser.Math.FloatBetween(h * 0.52, h * 0.8);
      const vy = -Math.sqrt(2 * gravity * peakHeight);
      const timeToPeak = Math.abs(vy) / gravity;
      const vx = (targetPeakX - x) / Math.max(timeToPeak, 0.35);

      const fruitId = isBomb ? null : FRUIT_IDS[Phaser.Math.Between(0, FRUIT_IDS.length - 1)];
      const texture = isBomb ? "fs-bomb" : `fs-fruit-${fruitId}`;
      const sprite = this.add
        .image(x, y, texture)
        .setScale(0.68 * s)
        .setDepth(10);

      this.targets.push({
        kind: isBomb ? "bomb" : "fruit",
        fruitId,
        sprite,
        vx,
        vy,
        spin: Phaser.Math.FloatBetween(-2.6, 2.6),
        radius: (isBomb ? 38 : 48) * s,
        sliced: false,
      });
    }
  }

  private handleSwing(playerId: string, angle: number, strength: number): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return;

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const ptr = inputAdapter.getPointer(playerId) ?? { x: 0, y: 0, t: 0 };
    const { x: px, y: py } = toScreenPoint(ptr.x, ptr.y, w, h);
    const seg = computeSlashSegment(px, py, angle, strength, s);
    const colorNum = Phaser.Display.Color.HexStringToColor(player.color).color;

    this.trails.push({
      ...seg,
      color: colorNum,
      lifeMs: 360,
      maxLifeMs: 360,
    });

    const hitPad = 14 * s;
    const hitFruits: ActiveTarget[] = [];
    const hitBombs: ActiveTarget[] = [];

    for (const target of this.targets) {
      if (target.sliced) continue;
      if (
        segmentCircleHit(
          target.sprite.x,
          target.sprite.y,
          target.radius + hitPad,
          seg.x1,
          seg.y1,
          seg.x2,
          seg.y2,
        )
      ) {
        target.sliced = true;
        if (target.kind === "fruit") {
          hitFruits.push(target);
        } else {
          hitBombs.push(target);
        }
      }
    }

    const bombAnchor = hitBombs[0]
      ? { x: hitBombs[0].sprite.x, y: hitBombs[0].sprite.y }
      : null;
    const fruitAnchor = hitFruits[0]
      ? { x: hitFruits[0].sprite.x, y: hitFruits[0].sprite.y }
      : null;

    for (const f of hitFruits) {
      this.spawnFruitSliceFx(f, angle, colorNum);
      f.sprite.destroy();
    }
    for (const b of hitBombs) {
      this.spawnBombExplosionFx(b.sprite.x, b.sprite.y);
      b.sprite.destroy();
    }
    this.targets = this.targets.filter((t) => !t.sliced);

    if (hitFruits.length === 0 && hitBombs.length === 0) {
      this.playSfx("fs-sfx-miss", 0.35);
      return;
    }

    const delta = computeSwingScoreDelta(hitFruits.length, hitBombs.length);
    const nextScore = clampScore((this.scoreMap.get(playerId) ?? 0) + delta);
    this.scoreMap.set(playerId, nextScore);
    this.updatePlayerHudScore(playerId, nextScore);

    if (bombAnchor) {
      this.playSfx("fs-sfx-bomb", 0.75);
      this.cameras.main.shake(180, 0.012);
      this.spawnFloatingText(
        bombAnchor.x,
        bombAnchor.y - 16,
        `-${hitBombs.length * BOMB_PENALTY} BOOM!`,
        "#FF5252",
      );
    }

    if (fruitAnchor) {
      const rate = Math.min(1.3, 0.95 + (hitFruits.length - 1) * 0.12);
      this.playSfx("fs-sfx-slice", 0.7, rate);
      const fruitPts =
        hitFruits.length * POINTS_PER_FRUIT + (hitFruits.length - 1) * COMBO_BONUS_PER_EXTRA;
      const label =
        hitFruits.length >= 2 ? `+${fruitPts} COMBO x${hitFruits.length}!` : `+${fruitPts}`;
      this.spawnFloatingText(fruitAnchor.x, fruitAnchor.y - 18, label, player.color);
    }
  }

  private spawnFruitSliceFx(target: ActiveTarget, angle: number, playerColor: number): void {
    const s = this.uiScale;
    const x = target.sprite.x;
    const y = target.sprite.y;
    const fruitId = target.fruitId ?? 1;

    // Hit spark along swing direction
    const spark = this.add
      .image(x, y, "fs-spark")
      .setRotation(angle)
      .setScale(0.65 * s)
      .setTint(playerColor)
      .setDepth(14);
    this.tweens.add({
      targets: spark,
      scale: 1.05 * s,
      alpha: 0,
      duration: 210,
      onComplete: () => spark.destroy(),
    });

    // Split halves perpendicular to cut angle
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const sepSpeed = 125 * s;

    const leftHalf = this.add
      .image(x, y, `fs-fruit-${fruitId}-left`)
      .setRotation(target.sprite.rotation)
      .setScale(0.68 * s)
      .setDepth(12);
    const rightHalf = this.add
      .image(x, y, `fs-fruit-${fruitId}-right`)
      .setRotation(target.sprite.rotation)
      .setScale(0.68 * s)
      .setDepth(12);

    this.halves.push(
      {
        sprite: leftHalf,
        vx: target.vx - nx * sepSpeed,
        vy: target.vy - ny * sepSpeed - 75 * s,
        spin: -3.8,
        lifeMs: 680,
        maxLifeMs: 680,
      },
      {
        sprite: rightHalf,
        vx: target.vx + nx * sepSpeed,
        vy: target.vy + ny * sepSpeed - 75 * s,
        spin: 3.8,
        lifeMs: 680,
        maxLifeMs: 680,
      },
    );

    const juiceColor = FRUIT_JUICE_COLORS[fruitId];
    for (let i = 0; i < 8; i++) {
      const spread = angle + Phaser.Math.FloatBetween(-0.9, 0.9);
      const spd = Phaser.Math.FloatBetween(110, 290) * s;
      this.droplets.push({
        x,
        y,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd - 40 * s,
        radius: Phaser.Math.FloatBetween(3, 6) * s,
        color: juiceColor,
        lifeMs: 420,
        maxLifeMs: 420,
      });
    }
  }

  private spawnBombExplosionFx(x: number, y: number): void {
    const s = this.uiScale;
    const boom = this.add
      .image(x, y, "fs-explosion")
      .setScale(0.65 * s)
      .setDepth(16);
    this.tweens.add({
      targets: boom,
      scale: 1.55 * s,
      alpha: 0,
      duration: 380,
      ease: "Cubic.easeOut",
      onComplete: () => boom.destroy(),
    });
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const s = this.uiScale;
    const txt = this.add
      .text(x, y, label, {
        fontFamily: FONT_MONO,
        fontSize: `${Math.round(22 * s)}px`,
        fontStyle: "bold",
        color,
        stroke: "#0E111B",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(25);
    this.tweens.add({
      targets: txt,
      y: y - 54 * s,
      alpha: 0,
      duration: 620,
      ease: "Cubic.easeOut",
      onComplete: () => txt.destroy(),
    });
  }

  private updatePlayerHudScore(playerId: string, score: number): void {
    const entry = this.hudEntries.find((e) => e.playerId === playerId);
    if (!entry) return;
    entry.scoreText.setText(`${score}`);
    if (score !== entry.lastScore) {
      entry.lastScore = score;
      this.tweens.add({
        targets: entry.scoreText,
        scale: 1.24,
        duration: 90,
        yoyo: true,
      });
    }
  }

  private stepPhysics(dt: number): void {
    const { height: h } = this.scale;
    const gravity = h * 0.92;
    const killY = h + 130;

    const keptTargets: ActiveTarget[] = [];
    for (const t of this.targets) {
      t.vy += gravity * dt;
      t.sprite.x += t.vx * dt;
      t.sprite.y += t.vy * dt;
      t.sprite.rotation += t.spin * dt;
      if (t.sprite.y > killY && t.vy > 0) {
        t.sprite.destroy();
      } else {
        keptTargets.push(t);
      }
    }
    this.targets = keptTargets;

    const keptHalves: SlicedHalf[] = [];
    for (const half of this.halves) {
      half.lifeMs -= dt * 1000;
      half.vy += gravity * 1.15 * dt;
      half.sprite.x += half.vx * dt;
      half.sprite.y += half.vy * dt;
      half.sprite.rotation += half.spin * dt;
      half.sprite.setAlpha(Math.max(0, half.lifeMs / half.maxLifeMs));
      if (half.lifeMs <= 0 || half.sprite.y > killY) {
        half.sprite.destroy();
      } else {
        keptHalves.push(half);
      }
    }
    this.halves = keptHalves;
  }

  private redrawEffects(delta: number): void {
    if (this.bombGlowLayer) {
      this.bombGlowLayer.clear();
      const pulse = 0.45 + 0.35 * Math.sin(this.time.now * 0.015);
      for (const t of this.targets) {
        if (t.kind !== "bomb") continue;
        this.bombGlowLayer.lineStyle(3, 0xff4d4f, pulse);
        this.bombGlowLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.05);
      }
    }

    if (!this.fxLayer) return;
    this.fxLayer.clear();

    const nextTrails: SlashTrail[] = [];
    for (const tr of this.trails) {
      tr.lifeMs -= delta;
      if (tr.lifeMs <= 0) continue;
      const alpha = tr.lifeMs / tr.maxLifeMs;
      this.fxLayer.lineStyle(10 * alpha + 2, tr.color, 0.75 * alpha);
      this.fxLayer.lineBetween(tr.x1, tr.y1, tr.x2, tr.y2);
      this.fxLayer.lineStyle(4 * alpha + 1, 0xffffff, 0.95 * alpha);
      this.fxLayer.lineBetween(tr.x1, tr.y1, tr.x2, tr.y2);
      nextTrails.push(tr);
    }
    this.trails = nextTrails;

    const dt = Math.min(delta, 50) / 1000;
    const g = this.scale.height * 0.75;
    const nextDrops: JuiceDrop[] = [];
    for (const d of this.droplets) {
      d.lifeMs -= delta;
      if (d.lifeMs <= 0) continue;
      d.vy += g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      this.fxLayer.fillStyle(d.color, Math.max(0, d.lifeMs / d.maxLifeMs));
      this.fxLayer.fillCircle(d.x, d.y, d.radius);
      nextDrops.push(d);
    }
    this.droplets = nextDrops;
  }

  private redrawCursors(): void {
    if (!this.cursorLayer) return;
    this.cursorLayer.clear();

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;

    for (const tag of this.cursorTags) {
      const p = this.players.find((pl) => pl.id === tag.playerId);
      const ptr = p ? inputAdapter.getPointer(p.id) : undefined;
      if (!p || !ptr) {
        tag.label.setVisible(false);
        continue;
      }

      const stale = inputAdapter.isStale(p.id);
      const alpha = stale ? 0.3 : 1;
      const color = Phaser.Display.Color.HexStringToColor(p.color).color;
      const { x, y } = toScreenPoint(ptr.x, ptr.y, w, h);
      const r = 15 * s;

      this.cursorLayer.lineStyle(3, color, alpha);
      this.cursorLayer.strokeCircle(x, y, r);
      this.cursorLayer.fillStyle(color, alpha);
      this.cursorLayer.fillCircle(x, y, 3.5 * s);
      // Angled blade cross ticks
      this.cursorLayer.lineBetween(x - r * 1.45, y - r * 1.45, x - r * 0.55, y - r * 0.55);
      this.cursorLayer.lineBetween(x + r * 0.55, y + r * 0.55, x + r * 1.45, y + r * 1.45);

      tag.label.setPosition(x, y - r - 6 * s).setAlpha(alpha).setVisible(true);
    }
  }

  private finishRound(): void {
    if (this.finished) return;
    this.finished = true;

    this.spawnTimer?.remove(false);
    this.spawnTimer = null;
    this.initialSpawnTimer?.remove(false);
    this.initialSpawnTimer = null;

    this.playSfx("fs-sfx-round-end", 0.75);

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    this.endBanner = this.add
      .text(w / 2, h / 2, "TIME'S UP!", {
        fontFamily: FONT_MONO,
        fontSize: `${Math.round(44 * s)}px`,
        fontStyle: "bold",
        color: "#F2F4F8",
        stroke: "#0E111B",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(50);

    const finalScores = buildFinalScores(this.players, this.scoreMap);
    this.endRound(finalScores);
  }

  private cleanup(): void {
    this.scale.off("resize", this.handleResize, this);
    this.spawnTimer?.remove(false);
    this.spawnTimer = null;
    this.initialSpawnTimer?.remove(false);
    this.initialSpawnTimer = null;
    this.tweens?.killAll();

    for (const t of this.targets) t.sprite.destroy();
    for (const half of this.halves) half.sprite.destroy();
    for (const entry of this.hudEntries) {
      entry.bg.destroy();
      entry.nameText.destroy();
      entry.scoreText.destroy();
    }
    for (const tag of this.cursorTags) tag.label.destroy();

    this.targets = [];
    this.halves = [];
    this.trails = [];
    this.droplets = [];
    this.hudEntries = [];
    this.cursorTags = [];
    this.scoreMap.clear();

    this.bg = null;
    this.vignette = null;
    this.bombGlowLayer = null;
    this.fxLayer = null;
    this.cursorLayer = null;
    this.timerBg = null;
    this.timerText = null;
    this.endBanner = null;
  }
}
