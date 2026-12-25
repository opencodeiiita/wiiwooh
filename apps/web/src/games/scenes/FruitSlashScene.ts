import Phaser from "phaser";
import type { ScenePlayer, SceneScore } from "../types";
import { inputAdapter } from "../systems/InputAdapter";
import { GameScene } from "./GameScene";

export type StagePoint = { x: number; y: number };
export type BladeSegment = { x1: number; y1: number; x2: number; y2: number };
export type VarietyId = 1 | 2 | 3 | 4 | 5;
export type HarvestPlatter = readonly [boolean, boolean, boolean, boolean, boolean];

export const EMPTY_PLATTER: HarvestPlatter = [false, false, false, false, false];
export const SCORE_NORMAL_FRUIT = 10;
export const SCORE_APEX_BONUS = 5;
export const SCORE_PLATTER_BONUS = 25;
export const SCORE_BOMB_PENALTY = 25;
export const APEX_VELOCITY_LIMIT = 185;
export const SCORE_MIN = -100_000;
export const SCORE_MAX = 100_000;

export const FRUIT_VARIETY_META: ReadonlyArray<{
  id: VarietyId;
  label: string;
  hex: string;
  color: number;
}> = [
  { id: 1, label: "Apple", hex: "#EF4444", color: 0xef4444 },
  { id: 2, label: "Pear", hex: "#84CC16", color: 0x84cc16 },
  { id: 3, label: "Lemon", hex: "#FACC15", color: 0xfacc15 },
  { id: 4, label: "Orange", hex: "#FB923C", color: 0xfb923c },
  { id: 5, label: "Peach", hex: "#F43F5E", color: 0xf43f5e },
];

const ASSET_BASE = "/assets/fruit-slash";
const CHUTE_FRACTIONS = [0.24, 0.5, 0.76] as const;

export function clampStageScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(SCORE_MIN, Math.min(SCORE_MAX, Math.round(score)));
}

export function toStagePoint(nx: number, ny: number, width: number, height: number): StagePoint {
  const cx = Math.max(-1, Math.min(1, nx));
  const cy = Math.max(-1, Math.min(1, ny));
  return {
    x: ((cx + 1) * 0.5) * width,
    y: ((cy + 1) * 0.5) * height,
  };
}

export function slashEndpoints(
  px: number,
  py: number,
  angle: number,
  strength: number,
  scale = 1,
): BladeSegment {
  const clampedStrength = Math.max(0.25, Math.min(1.5, Number.isFinite(strength) ? strength : 0.8));
  const halfLen = (88 + clampedStrength * 48) * scale;
  const dx = Math.cos(angle) * halfLen;
  const dy = Math.sin(angle) * halfLen;
  return { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy };
}

export function segmentHitsCircle(seg: BladeSegment, cx: number, cy: number, radius: number): boolean {
  const abx = seg.x2 - seg.x1;
  const aby = seg.y2 - seg.y1;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-6) {
    return Math.hypot(cx - seg.x1, cy - seg.y1) <= radius;
  }
  const t = Math.max(0, Math.min(1, ((cx - seg.x1) * abx + (cy - seg.y1) * aby) / lenSq));
  const closestX = seg.x1 + t * abx;
  const closestY = seg.y1 + t * aby;
  return Math.hypot(cx - closestX, cy - closestY) <= radius;
}

export function isApexWindow(vy: number, y: number, arenaHeight: number): boolean {
  return Math.abs(vy) <= APEX_VELOCITY_LIMIT && y <= arenaHeight * 0.62;
}

export function applyHarvestToPlatter(
  platter: HarvestPlatter,
  variety: VarietyId,
): { platter: HarvestPlatter; completed: boolean } {
  const next: [boolean, boolean, boolean, boolean, boolean] = [...platter];
  next[variety - 1] = true;
  if (next.every(Boolean)) {
    return { platter: EMPTY_PLATTER, completed: true };
  }
  return { platter: next, completed: false };
}

export function scoreSliceAction(params: {
  regularHits: number;
  apexHits: number;
  bombHits: number;
  platterCompletions: number;
}): number {
  const regular = Math.max(0, Math.floor(params.regularHits));
  const apex = Math.max(0, Math.floor(params.apexHits));
  const bombs = Math.max(0, Math.floor(params.bombHits));
  const platters = Math.max(0, Math.floor(params.platterCompletions));
  return (
    regular * SCORE_NORMAL_FRUIT +
    apex * (SCORE_NORMAL_FRUIT + SCORE_APEX_BONUS) +
    platters * SCORE_PLATTER_BONUS -
    bombs * SCORE_BOMB_PENALTY
  );
}

export function formatClockSeconds(remainingMs: number): string {
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  return `${secs}s`;
}

export function collectRoundScores(
  players: readonly ScenePlayer[],
  scores: ReadonlyMap<string, number>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: clampStageScore(scores.get(p.id) ?? 0),
  }));
}

export function findWinnerIds(scores: readonly SceneScore[]): string[] {
  if (scores.length === 0) return [];
  const top = Math.max(...scores.map((s) => s.score));
  return scores.filter((s) => s.score === top).map((s) => s.playerId);
}

type FlyingTarget = {
  kind: "fruit" | "bomb";
  variety: VarietyId;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  radius: number;
  sliced: boolean;
  enteredArena: boolean;
  phase: number;
};

type CutHalf = {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
};

type JuiceDrop = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
};

type BrushStroke = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
};

type ChuteRipple = {
  x: number;
  y: number;
  lifeMs: number;
  maxLifeMs: number;
  color: number;
};

type FloatingCallout = {
  label: Phaser.GameObjects.Text;
  vy: number;
  lifeMs: number;
  maxLifeMs: number;
};

type BlastWave = {
  x: number;
  y: number;
  lifeMs: number;
  maxLifeMs: number;
  maxRadius: number;
  color: number;
};

type DustMote = {
  nx: number;
  ny: number;
  radius: number;
  speedY: number;
  phase: number;
};

type PlayerCardHud = {
  playerId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  colorHex: string;
  colorNum: number;
  nameText: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
  apexText: Phaser.GameObjects.Text;
  championText: Phaser.GameObjects.Text;
};

type BladeCursor = {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  bladeSpin: number;
  kickMs: number;
  trail: StagePoint[];
  badge: Phaser.GameObjects.Text;
  colorHex: string;
  colorNum: number;
};

export class FruitSlashScene extends GameScene {
  private scores = new Map<string, number>();
  private apexCounts = new Map<string, number>();
  private platters = new Map<string, HarvestPlatter>();
  private targets: FlyingTarget[] = [];
  private halves: CutHalf[] = [];
  private droplets: JuiceDrop[] = [];
  private strokes: BrushStroke[] = [];
  private ripples: ChuteRipple[] = [];
  private waves: BlastWave[] = [];
  private callouts: FloatingCallout[] = [];
  private motes: DustMote[] = [];
  private hudCards: PlayerCardHud[] = [];
  private cursors = new Map<string, BladeCursor>();

  private bgImage?: Phaser.GameObjects.Image;
  private lanternGfx?: Phaser.GameObjects.Graphics;
  private moteGfx?: Phaser.GameObjects.Graphics;
  private railGfx?: Phaser.GameObjects.Graphics;
  private shadowGfx?: Phaser.GameObjects.Graphics;
  private haloGfx?: Phaser.GameObjects.Graphics;
  private fxGfx?: Phaser.GameObjects.Graphics;
  private hudGfx?: Phaser.GameObjects.Graphics;
  private clockGfx?: Phaser.GameObjects.Graphics;
  private cursorGfx?: Phaser.GameObjects.Graphics;
  private vignetteGfx?: Phaser.GameObjects.Graphics;

  private clockText?: Phaser.GameObjects.Text;
  private endBannerBg?: Phaser.GameObjects.Graphics;
  private endTitleText?: Phaser.GameObjects.Text;
  private endSubText?: Phaser.GameObjects.Text;

  private remainingMs = 0;
  private elapsedMs = 0;
  private launchCooldownMs = 350;
  private volleyCounter = 0;
  private lastTickSecond = -1;
  private lastMissSfxMs = -1000;
  private vignetteAlpha = 0;
  private finished = false;
  private reducedMotion = false;

  constructor() {
    super("FruitSlash");
  }

  preload(): void {
    this.queueImage("fruit-slash-bg", `${ASSET_BASE}/background.png`);
    for (let i = 1; i <= 5; i++) {
      this.queueImage(`fruit-${i}`, `${ASSET_BASE}/sprites/fruit-${i}.png`);
      this.queueImage(`fruit-${i}-left`, `${ASSET_BASE}/sprites/fruit-${i}-left.png`);
      this.queueImage(`fruit-${i}-right`, `${ASSET_BASE}/sprites/fruit-${i}-right.png`);
    }
    this.queueImage("fruit-bomb", `${ASSET_BASE}/sprites/bomb.png`);
    this.queueImage("fruit-explosion", `${ASSET_BASE}/sprites/explosion.png`);
    this.queueImage("fruit-spark", `${ASSET_BASE}/sprites/slash-trail.png`);

    this.queueAudio("fs-slice", `${ASSET_BASE}/audio/slice.ogg`);
    this.queueAudio("fs-bomb", `${ASSET_BASE}/audio/bomb.ogg`);
    this.queueAudio("fs-miss", `${ASSET_BASE}/audio/miss.ogg`);
    this.queueAudio("fs-tick", `${ASSET_BASE}/audio/tick.ogg`);
    this.queueAudio("fs-round-end", `${ASSET_BASE}/audio/round-end.ogg`);
  }

  create(): void {
    this.resetRuntimeState();
    this.reducedMotion = this.detectReducedMotion();
    this.remainingMs = Math.max(1000, this.durationMs);

    this.buildVisualLayers();
    this.seedDustMotes();
    this.initPlayersAndHud();
    this.layoutStage();
    this.redrawPlayerHud();

    this.scale.on("resize", this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this);
  }

  update(_time: number, delta: number): void {
    if (this.finished) return;
    const physDtMs = Math.min(delta, 50);
    const dt = physDtMs / 1000;

    this.elapsedMs += delta;
    this.remainingMs = Math.max(0, this.remainingMs - delta);

    this.updateClockVisuals();
    this.updateDustMotes(dt);
    this.updateLaunchVolleys(delta);
    this.updateTargets(dt);
    this.updateCutHalves(dt);
    this.updateDroplets(physDtMs, dt);
    this.updateEffects(physDtMs);
    this.updateCallouts(physDtMs, dt);
    this.updateCursors(physDtMs);
    this.handlePlayerSwings();
    this.renderDynamicLayers();

    if (this.remainingMs <= 0) {
      this.finishRound();
    }
  }

  private resetRuntimeState(): void {
    this.scores.clear();
    this.apexCounts.clear();
    this.platters.clear();
    this.targets = [];
    this.halves = [];
    this.droplets = [];
    this.strokes = [];
    this.ripples = [];
    this.waves = [];
    this.callouts = [];
    this.motes = [];
    this.hudCards = [];
    this.cursors.clear();

    this.remainingMs = 0;
    this.elapsedMs = 0;
    this.launchCooldownMs = 320;
    this.volleyCounter = 0;
    this.lastTickSecond = -1;
    this.lastMissSfxMs = -1000;
    this.vignetteAlpha = 0;
    this.finished = false;
  }

  private detectReducedMotion(): boolean {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  private queueImage(key: string, url: string): void {
    if (!this.textures.exists(key)) this.load.image(key, url);
  }

  private queueAudio(key: string, url: string): void {
    if (!this.cache.audio.exists(key)) this.load.audio(key, url);
  }

  private playAudio(key: string, volume = 0.55): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume });
    }
  }

  private parseColor(hex: string): number {
    return Phaser.Display.Color.HexStringToColor(hex).color;
  }

  private getUiScale(): number {
    const { width, height } = this.scale;
    return Phaser.Math.Clamp(Math.min(width / 1280, height / 720), 0.72, 1.45);
  }

  private getRailY(): number {
    return this.scale.height - Math.round(126 * this.getUiScale());
  }

  private getGravity(): number {
    return 860 * this.getUiScale();
  }

  private buildVisualLayers(): void {
    const { width, height } = this.scale;

    if (this.textures.exists("fruit-slash-bg")) {
      this.bgImage = this.add.image(width / 2, height / 2, "fruit-slash-bg").setDepth(0).setTint(0xd4bea8);
    }
    this.lanternGfx = this.add.graphics().setDepth(2);
    this.moteGfx = this.add.graphics().setDepth(4);
    this.railGfx = this.add.graphics().setDepth(6);
    this.shadowGfx = this.add.graphics().setDepth(8);
    this.haloGfx = this.add.graphics().setDepth(9);
    this.fxGfx = this.add.graphics().setDepth(15);
    this.hudGfx = this.add.graphics().setDepth(26);
    this.clockGfx = this.add.graphics().setDepth(26);
    this.cursorGfx = this.add.graphics().setDepth(32);
    this.vignetteGfx = this.add.graphics().setDepth(40);

    const ui = this.getUiScale();
    this.clockText = this.add
      .text(width - Math.round(88 * ui), Math.round(74 * ui), formatClockSeconds(this.remainingMs), {
        color: "#FFFBEB",
        fontSize: `${Math.round(28 * ui)}px`,
        fontStyle: "bold",
        stroke: "#1F130B",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(27);
  }

  private seedDustMotes(): void {
    for (let i = 0; i < 18; i++) {
      this.motes.push({
        nx: (i * 0.055 + 0.04) % 1,
        ny: (i * 0.13 + 0.1) % 0.85,
        radius: 1.8 + (i % 3) * 0.8,
        speedY: 0.012 + (i % 4) * 0.004,
        phase: i * 0.9,
      });
    }
  }

  private initPlayersAndHud(): void {
    const players = this.players;
    for (const p of players) {
      if (!this.scores.has(p.id)) this.scores.set(p.id, 0);
      if (!this.apexCounts.has(p.id)) this.apexCounts.set(p.id, 0);
      if (!this.platters.has(p.id)) this.platters.set(p.id, EMPTY_PLATTER);
    }

    for (const card of this.hudCards) {
      card.nameText.destroy();
      card.scoreText.destroy();
      card.apexText.destroy();
      card.championText.destroy();
    }
    this.hudCards = [];

    for (const cur of this.cursors.values()) {
      cur.badge.destroy();
    }
    this.cursors.clear();

    const { width, height } = this.scale;
    const ui = this.getUiScale();
    const count = Math.max(1, players.length);
    const cardW = Math.round(Math.min(255 * ui, (width - 80 * ui) / count - 14 * ui));
    const cardH = Math.round(88 * ui);
    const gap = Math.round(14 * ui);
    const totalW = count * cardW + Math.max(0, count - 1) * gap;
    const startX = Math.round((width - totalW) / 2);
    const cardY = Math.round(height - cardH - 16 * ui);

    players.forEach((p, idx) => {
      const colorNum = this.parseColor(p.color);
      const cx = startX + idx * (cardW + gap);

      const nameText = this.add
        .text(cx + Math.round(14 * ui), cardY + Math.round(14 * ui), p.name, {
          color: p.color,
          fontSize: `${Math.round(17 * ui)}px`,
          fontStyle: "bold",
          stroke: "#120A05",
          strokeThickness: 3,
        })
        .setDepth(27);

      const scoreText = this.add
        .text(cx + cardW - Math.round(14 * ui), cardY + Math.round(12 * ui), "0", {
          color: "#FFFBEB",
          fontSize: `${Math.round(25 * ui)}px`,
          fontStyle: "bold",
          stroke: "#120A05",
          strokeThickness: 4,
        })
        .setOrigin(1, 0)
        .setDepth(27);

      const apexText = this.add
        .text(cx + Math.round(14 * ui), cardY + Math.round(41 * ui), "", {
          color: "#67E8F9",
          fontSize: `${Math.round(12 * ui)}px`,
          fontStyle: "bold",
        })
        .setDepth(27);

      const championText = this.add
        .text(cx + cardW - Math.round(14 * ui), cardY + Math.round(41 * ui), "CHAMPION", {
          color: "#FDE047",
          fontSize: `${Math.round(12 * ui)}px`,
          fontStyle: "bold",
        })
        .setOrigin(1, 0)
        .setVisible(false)
        .setDepth(27);

      this.hudCards.push({
        playerId: p.id,
        x: cx,
        y: cardY,
        w: cardW,
        h: cardH,
        colorHex: p.color,
        colorNum,
        nameText,
        scoreText,
        apexText,
        championText,
      });

      const initX = width * (0.28 + idx * 0.15);
      const initY = height * 0.45;
      const badge = this.add
        .text(initX, initY + Math.round(28 * ui), p.name, {
          color: "#FFFBEB",
          backgroundColor: "#140B06",
          padding: { x: 6, y: 2 },
          fontSize: `${Math.round(12 * ui)}px`,
          fontStyle: "bold",
        })
        .setOrigin(0.5)
        .setDepth(33);

      this.cursors.set(p.id, {
        x: initX,
        y: initY,
        targetX: initX,
        targetY: initY,
        bladeSpin: idx * 0.7,
        kickMs: 0,
        trail: [],
        badge,
        colorHex: p.color,
        colorNum,
      });
    });
  }

  private layoutStage(): void {
    const { width, height } = this.scale;
    const ui = this.getUiScale();

    if (this.bgImage && this.textures.exists("fruit-slash-bg")) {
      const tex = this.textures.get("fruit-slash-bg").getSourceImage() as {
        width: number;
        height: number;
      };
      const coverScale = Math.max(width / Math.max(1, tex.width), height / Math.max(1, tex.height));
      this.bgImage.setPosition(width / 2, height / 2).setScale(coverScale);
    }

    if (this.lanternGfx) {
      this.lanternGfx.clear();
      // Subtle top & bottom warm theater framing
      this.lanternGfx.fillStyle(0x130a04, 0.34);
      this.lanternGfx.fillRect(0, 0, width, Math.round(18 * ui));
      this.lanternGfx.fillStyle(0x130a04, 0.42);
      this.lanternGfx.fillRect(0, height - Math.round(122 * ui), width, Math.round(122 * ui));

      // Warm paper-lantern overhead light pools
      for (const nx of [0.22, 0.5, 0.78]) {
        const lx = width * nx;
        this.lanternGfx.fillStyle(0xfbbf24, 0.05);
        this.lanternGfx.fillEllipse(lx, height * 0.2, width * 0.34, height * 0.44);
        this.lanternGfx.fillStyle(0xfde68a, 0.045);
        this.lanternGfx.fillEllipse(lx, height * 0.12, width * 0.18, height * 0.24);
      }

      // Golden bamboo side trim framing the arena cleanly
      this.lanternGfx.lineStyle(Math.max(2, 3 * ui), 0xd97706, 0.45);
      this.lanternGfx.strokeRect(
        Math.round(8 * ui),
        Math.round(8 * ui),
        width - Math.round(16 * ui),
        height - Math.round(16 * ui),
      );
    }

    if (this.clockText) {
      this.clockText.setPosition(width - Math.round(86 * ui), Math.round(74 * ui));
      this.clockText.setFontSize(`${Math.round(28 * ui)}px`);
    }

    this.drawBambooLaunchRail();
    this.redrawPlayerHud();
  }

  private drawBambooLaunchRail(): void {
    if (!this.railGfx) return;
    const { width } = this.scale;
    const ui = this.getUiScale();
    const railY = this.getRailY();
    const railH = Math.round(12 * ui);

    this.railGfx.clear();
    // Wooden rail bar separating slicing stage and HUD deck
    this.railGfx.fillStyle(0x2d180a, 0.92);
    this.railGfx.fillRoundedRect(Math.round(18 * ui), railY - railH / 2, width - Math.round(36 * ui), railH, 6 * ui);
    this.railGfx.lineStyle(Math.max(1.5, 2 * ui), 0xd97706, 0.55);
    this.railGfx.strokeRoundedRect(Math.round(18 * ui), railY - railH / 2, width - Math.round(36 * ui), railH, 6 * ui);

    // Three brass launch chutes along the rail
    for (const frac of CHUTE_FRACTIONS) {
      const cx = width * frac;
      this.railGfx.fillStyle(0x1f1107, 1);
      this.railGfx.fillRoundedRect(cx - 26 * ui, railY - 9 * ui, 52 * ui, 18 * ui, 5 * ui);
      this.railGfx.lineStyle(2 * ui, 0xfbbf24, 0.7);
      this.railGfx.strokeRoundedRect(cx - 26 * ui, railY - 9 * ui, 52 * ui, 18 * ui, 5 * ui);
    }
  }

  private handleResize(): void {
    this.initPlayersAndHud();
    this.layoutStage();
    if (this.finished) {
      const { width, height } = this.scale;
      this.drawEndPlaque(width / 2, height * 0.43);
    }
  }

  private updateClockVisuals(): void {
    const secs = Math.max(0, Math.ceil(this.remainingMs / 1000));
    const clockStr = formatClockSeconds(this.remainingMs);
    if (this.clockText) {
      this.clockText.setText(clockStr);
      this.clockText.setColor(secs <= 3 ? "#FCA5A5" : "#FFFBEB");
    }

    if (secs !== this.lastTickSecond && secs >= 1 && secs <= 5) {
      this.lastTickSecond = secs;
      this.playAudio("fs-tick", 0.45);
    }
  }

  private updateDustMotes(dt: number): void {
    if (!this.moteGfx) return;
    const { width, height } = this.scale;
    this.moteGfx.clear();

    for (const m of this.motes) {
      if (!this.reducedMotion) {
        m.ny -= m.speedY * dt;
        if (m.ny < 0.04) m.ny = 0.82;
        m.phase += dt * 1.4;
      }
      const px = width * m.nx + Math.sin(m.phase) * 14;
      const py = height * m.ny;
      this.moteGfx.fillStyle(0xfef3c7, 0.18);
      this.moteGfx.fillCircle(px, py, m.radius);
    }
  }

  private updateLaunchVolleys(dtMs: number): void {
    this.launchCooldownMs -= dtMs;
    if (this.launchCooldownMs > 0) return;

    this.volleyCounter++;
    const rushFactor = this.remainingMs <= 3000 ? 1.25 : 1;
    const nextInterval = (1120 - Math.min(280, this.volleyCounter * 28)) / rushFactor;
    this.launchCooldownMs = Math.max(540, nextInterval);

    const { width } = this.scale;
    const ui = this.getUiScale();
    const railY = this.getRailY();
    const fruitCount = this.volleyCounter % 3 === 0 ? 4 : this.volleyCounter % 2 === 0 ? 3 : 2;
    const spawnBomb = this.elapsedMs >= 1100 && (this.volleyCounter % 2 === 0 || this.remainingMs <= 4000);

    // Choose alternating chutes so fruits cross cleanly through upper-center stage
    for (let i = 0; i < fruitCount; i++) {
      const chuteIndex = (this.volleyCounter + i) % CHUTE_FRACTIONS.length;
      const startX = width * CHUTE_FRACTIONS[chuteIndex] + Phaser.Math.FloatBetween(-26 * ui, 26 * ui);
      const startY = railY - 10 * ui;
      const variety = (((this.volleyCounter + i) % 5) + 1) as VarietyId;
      this.launchSingleTarget("fruit", variety, startX, startY, chuteIndex);
    }

    if (spawnBomb) {
      const chuteIndex = (this.volleyCounter + 1) % CHUTE_FRACTIONS.length;
      const startX = width * CHUTE_FRACTIONS[chuteIndex] + Phaser.Math.FloatBetween(-18 * ui, 18 * ui);
      this.launchSingleTarget("bomb", 1, startX, railY - 10 * ui, chuteIndex);
    }
  }

  private launchSingleTarget(
    kind: "fruit" | "bomb",
    variety: VarietyId,
    startX: number,
    startY: number,
    chuteIndex: number,
  ): void {
    const { width, height } = this.scale;
    const ui = this.getUiScale();
    const gravity = this.getGravity();

    // Aim apex comfortably in y = 21%..36% of stage so Apex Hang-Time is crisp and clear
    const apexY = height * Phaser.Math.FloatBetween(0.21, 0.36);
    const rise = Math.max(120 * ui, startY - apexY);
    const vy = -Math.sqrt(2 * gravity * rise);
    const flightTime = (2 * Math.abs(vy)) / gravity;

    // Curve horizontally toward center/opposite third
    const targetEndX =
      chuteIndex === 0
        ? width * Phaser.Math.FloatBetween(0.45, 0.72)
        : chuteIndex === 2
          ? width * Phaser.Math.FloatBetween(0.28, 0.55)
          : width * Phaser.Math.FloatBetween(0.25, 0.75);
    const vx = Phaser.Math.Clamp((targetEndX - startX) / Math.max(0.65, flightTime * 0.65), -260 * ui, 260 * ui);

    const key = kind === "bomb" ? "fruit-bomb" : `fruit-${variety}`;
    const sprite = this.add.image(startX, startY, key).setScale(0.66 * ui).setDepth(10);

    const rippleColor = kind === "bomb" ? 0xf87171 : 0xfbbf24;
    this.ripples.push({ x: startX, y: startY, lifeMs: 0, maxLifeMs: 360, color: rippleColor });

    this.targets.push({
      kind,
      variety,
      sprite,
      x: startX,
      y: startY,
      vx,
      vy,
      spin: Phaser.Math.FloatBetween(-2.2, 2.2),
      radius: (kind === "bomb" ? 42 : 48) * ui,
      sliced: false,
      enteredArena: false,
      phase: 0,
    });
  }

  private updateTargets(dt: number): void {
    const { width, height } = this.scale;
    const gravity = this.getGravity();
    const fallCutoff = this.getRailY() + 36;

    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      if (t.sliced) {
        t.sprite.destroy();
        this.targets.splice(i, 1);
        continue;
      }

      t.vy += gravity * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.phase += dt * 4.2;

      if (t.x < 56 || t.x > width - 56) {
        t.vx *= -0.75;
        t.x = Phaser.Math.Clamp(t.x, 56, width - 56);
      }

      if (t.y < height * 0.65) t.enteredArena = true;

      t.sprite.setPosition(t.x, t.y);
      if (!this.reducedMotion) {
        t.sprite.setRotation(t.sprite.rotation + t.spin * dt);
      }

      if (t.enteredArena && t.vy > 0 && t.y > fallCutoff) {
        if (t.kind === "fruit" && this.elapsedMs - this.lastMissSfxMs > 380) {
          this.lastMissSfxMs = this.elapsedMs;
          this.playAudio("fs-miss", 0.25);
        }
        t.sprite.destroy();
        this.targets.splice(i, 1);
      }
    }
  }

  private updateCutHalves(dt: number): void {
    const gravity = this.getGravity() * 1.15;
    const limitY = this.scale.height + 120;

    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.vy += gravity * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.sprite.setPosition(h.x, h.y);
      if (!this.reducedMotion) {
        h.sprite.setRotation(h.sprite.rotation + h.spin * dt);
      }
      if (h.y > limitY) {
        h.sprite.destroy();
        this.halves.splice(i, 1);
      }
    }
  }

  private updateDroplets(dtMs: number, dt: number): void {
    const gravity = this.getGravity() * 0.9;
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.lifeMs += dtMs;
      if (d.lifeMs >= d.maxLifeMs) {
        this.droplets.splice(i, 1);
        continue;
      }
      d.vy += gravity * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
  }

  private updateEffects(dtMs: number): void {
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      this.strokes[i].lifeMs += dtMs;
      if (this.strokes[i].lifeMs >= this.strokes[i].maxLifeMs) this.strokes.splice(i, 1);
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].lifeMs += dtMs;
      if (this.ripples[i].lifeMs >= this.ripples[i].maxLifeMs) this.ripples.splice(i, 1);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].lifeMs += dtMs;
      if (this.waves[i].lifeMs >= this.waves[i].maxLifeMs) this.waves.splice(i, 1);
    }
    if (this.vignetteAlpha > 0) {
      this.vignetteAlpha = Math.max(0, this.vignetteAlpha - dtMs / 380);
    }
  }

  private updateCallouts(dtMs: number, dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.lifeMs += dtMs;
      if (c.lifeMs >= c.maxLifeMs) {
        c.label.destroy();
        this.callouts.splice(i, 1);
        continue;
      }
      c.label.setPosition(c.label.x, c.label.y + c.vy * dt);
      const t = c.lifeMs / c.maxLifeMs;
      c.label.setAlpha(t < 0.72 ? 1 : Math.max(0, (1 - t) / 0.28));
    }
  }

  private updateCursors(dtMs: number): void {
    const { width, height } = this.scale;
    const ui = this.getUiScale();
    const blend = Math.min(1, dtMs / 32);

    for (const p of this.players) {
      const cur = this.cursors.get(p.id);
      if (!cur) continue;

      const ptr = inputAdapter.getPointer(p.id);
      if (ptr) {
        const pt = toStagePoint(ptr.x, ptr.y, width, height);
        cur.targetX = Phaser.Math.Clamp(pt.x, 24 * ui, width - 24 * ui);
        cur.targetY = Phaser.Math.Clamp(pt.y, 24 * ui, this.getRailY() - 10 * ui);
      }

      if (this.reducedMotion) {
        cur.x = cur.targetX;
        cur.y = cur.targetY;
      } else {
        cur.x += (cur.targetX - cur.x) * blend;
        cur.y += (cur.targetY - cur.y) * blend;
      }

      if (cur.kickMs > 0) cur.kickMs = Math.max(0, cur.kickMs - dtMs);
      cur.bladeSpin += (cur.kickMs > 0 ? 11 : 1.5) * (dtMs / 1000);

      cur.trail.unshift({ x: cur.x, y: cur.y });
      if (cur.trail.length > 4) cur.trail.pop();

      const stale = inputAdapter.isStale(p.id);
      cur.badge.setPosition(cur.x, cur.y + Math.round(28 * ui)).setAlpha(stale ? 0.38 : 0.95);
    }
  }

  private handlePlayerSwings(): void {
    const actions = inputAdapter.drainActions();
    if (actions.length === 0) return;

    const { width, height } = this.scale;
    const ui = this.getUiScale();

    for (const action of actions) {
      if (action.kind !== "swing") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;

      const ptr = inputAdapter.getPointer(player.id);
      const cur = this.cursors.get(player.id);
      const origin = ptr
        ? toStagePoint(ptr.x, ptr.y, width, height)
        : cur
          ? { x: cur.x, y: cur.y }
          : { x: width / 2, y: height * 0.45 };

      const seg = slashEndpoints(origin.x, origin.y, action.angle, action.strength, ui);
      const colorNum = cur?.colorNum ?? this.parseColor(player.color);

      if (cur) {
        cur.x = origin.x;
        cur.y = origin.y;
        cur.targetX = origin.x;
        cur.targetY = origin.y;
        cur.kickMs = 220;
      }

      this.strokes.push({
        x1: seg.x1,
        y1: seg.y1,
        x2: seg.x2,
        y2: seg.y2,
        color: colorNum,
        lifeMs: 0,
        maxLifeMs: 220,
      });

      let regularHits = 0;
      let apexHits = 0;
      let bombHits = 0;
      let platterCompletions = 0;
      let lastX = origin.x;
      let lastY = origin.y;

      let platter = this.platters.get(player.id) ?? EMPTY_PLATTER;

      for (const target of this.targets) {
        if (target.sliced) continue;
        if (!segmentHitsCircle(seg, target.x, target.y, target.radius + 10 * ui)) continue;

        target.sliced = true;
        lastX = target.x;
        lastY = target.y;

        if (target.kind === "bomb") {
          bombHits++;
          platter = EMPTY_PLATTER;
          this.spawnBombBlast(target.x, target.y);
        } else {
          const apex = isApexWindow(target.vy, target.y, height);
          if (apex) {
            apexHits++;
            this.apexCounts.set(player.id, (this.apexCounts.get(player.id) ?? 0) + 1);
          } else {
            regularHits++;
          }
          const harvest = applyHarvestToPlatter(platter, target.variety);
          platter = harvest.platter;
          if (harvest.completed) platterCompletions++;
          this.spawnFruitSplit(target, action.angle, colorNum, apex);
        }
      }

      this.platters.set(player.id, platter);

      if (regularHits === 0 && apexHits === 0 && bombHits === 0) continue;

      const delta = scoreSliceAction({ regularHits, apexHits, bombHits, platterCompletions });
      const prevScore = this.scores.get(player.id) ?? 0;
      this.scores.set(player.id, clampStageScore(prevScore + delta));

      if (bombHits > 0) {
        this.playAudio("fs-bomb", 0.65);
        this.spawnCallout(lastX, lastY - 12 * ui, `BOOM! ${delta}`, "#FCA5A5");
      } else {
        this.playAudio("fs-slice", 0.58);
        if (platterCompletions > 0) {
          this.spawnCallout(lastX, lastY - 18 * ui, `SALAD +${delta}!`, "#FDE047");
        } else if (apexHits > 0) {
          this.spawnCallout(lastX, lastY - 14 * ui, `APEX! +${delta}`, "#67E8F9");
        } else {
          this.spawnCallout(lastX, lastY - 10 * ui, `+${delta}`, player.color);
        }
      }

      this.redrawPlayerHud();
    }
  }

  private spawnFruitSplit(target: FlyingTarget, cutAngle: number, playerColor: number, isApex: boolean): void {
    const ui = this.getUiScale();
    const perpX = -Math.sin(cutAngle);
    const perpY = Math.cos(cutAngle);
    const meta = FRUIT_VARIETY_META[target.variety - 1];

    const leftHalf = this.add
      .image(target.x - perpX * 8 * ui, target.y - perpY * 8 * ui, `fruit-${target.variety}-left`)
      .setScale(0.66 * ui)
      .setRotation(target.sprite.rotation)
      .setDepth(12);
    const rightHalf = this.add
      .image(target.x + perpX * 8 * ui, target.y + perpY * 8 * ui, `fruit-${target.variety}-right`)
      .setScale(0.66 * ui)
      .setRotation(target.sprite.rotation)
      .setDepth(12);

    const spread = 175 * ui;
    this.halves.push(
      {
        sprite: leftHalf,
        x: leftHalf.x,
        y: leftHalf.y,
        vx: target.vx - perpX * spread,
        vy: Math.min(target.vy, -80 * ui) - Math.abs(perpY) * 60 * ui,
        spin: -3.2,
      },
      {
        sprite: rightHalf,
        x: rightHalf.x,
        y: rightHalf.y,
        vx: target.vx + perpX * spread,
        vy: Math.min(target.vy, -80 * ui) + Math.abs(perpY) * 30 * ui,
        spin: 3.2,
      },
    );

    // Hit-spark sprite rotated cleanly with the slice angle
    if (this.textures.exists("fruit-spark")) {
      const spark = this.add
        .image(target.x, target.y, "fruit-spark")
        .setScale(0.55 * ui)
        .setRotation(cutAngle)
        .setTint(isApex ? 0x67e8f9 : playerColor)
        .setDepth(16);
      this.tweens.add({
        targets: spark,
        scale: 1.15 * ui,
        alpha: 0,
        duration: 210,
        onComplete: () => spark.destroy(),
      });
    }

    // Falling citrus juice droplets
    for (let d = 0; d < 5; d++) {
      const a = cutAngle + (d - 2) * 0.55;
      const spd = (120 + d * 38) * ui;
      this.droplets.push({
        x: target.x,
        y: target.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90 * ui,
        r: (3.2 + (d % 2) * 1.4) * ui,
        color: isApex ? 0x67e8f9 : meta.color,
        lifeMs: 0,
        maxLifeMs: 520,
      });
    }
  }

  private spawnBombBlast(x: number, y: number): void {
    const ui = this.getUiScale();
    if (this.textures.exists("fruit-explosion")) {
      const boom = this.add.image(x, y, "fruit-explosion").setScale(0.85 * ui).setDepth(16);
      this.tweens.add({
        targets: boom,
        scale: 1.45 * ui,
        alpha: 0,
        duration: 340,
        onComplete: () => boom.destroy(),
      });
    }

    this.waves.push({
      x,
      y,
      lifeMs: 0,
      maxLifeMs: 360,
      maxRadius: 118 * ui,
      color: 0xf87171,
    });

    if (!this.reducedMotion) {
      this.vignetteAlpha = 0.72;
      this.cameras.main.shake(180, 0.009);
    }
  }

  private spawnCallout(x: number, y: number, labelStr: string, colorHex: string): void {
    const { width } = this.scale;
    const ui = this.getUiScale();
    const safeX = Phaser.Math.Clamp(x, 85 * ui, width - 85 * ui);
    const label = this.add
      .text(safeX, Math.max(95 * ui, y), labelStr, {
        color: colorHex,
        fontSize: `${Math.round(23 * ui)}px`,
        fontStyle: "bold",
        stroke: "#120A05",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(22);

    this.callouts.push({ label, vy: -52 * ui, lifeMs: 0, maxLifeMs: 850 });
  }

  private renderDynamicLayers(): void {
    const ui = this.getUiScale();

    // Soft target drop shadows
    if (this.shadowGfx) {
      this.shadowGfx.clear();
      this.shadowGfx.fillStyle(0x090402, 0.3);
      for (const t of this.targets) {
        if (t.sliced) continue;
        this.shadowGfx.fillEllipse(t.x + 10 * ui, t.y + 18 * ui, t.radius * 1.15, t.radius * 0.55);
      }
    }

    // Target halos: icy cyan apex ring during hang-time vs 8-tick hazard dial on bombs
    if (this.haloGfx) {
      this.haloGfx.clear();
      for (const t of this.targets) {
        if (t.sliced) continue;
        if (t.kind === "bomb") {
          const r = t.radius + 9 * ui;
          this.haloGfx.lineStyle(2.5 * ui, 0xf87171, 0.85);
          for (let s = 0; s < 8; s++) {
            const a0 = t.phase * 0.7 + (s * Math.PI) / 4;
            const a1 = a0 + Math.PI / 9;
            this.haloGfx.beginPath();
            this.haloGfx.moveTo(t.x + Math.cos(a0) * r, t.y + Math.sin(a0) * r);
            this.haloGfx.lineTo(t.x + Math.cos(a1) * r, t.y + Math.sin(a1) * r);
            this.haloGfx.strokePath();
          }
          // Glowing fuse spark on top-right edge of bomb
          this.haloGfx.fillStyle(0xfbbf24, 0.92);
          this.haloGfx.fillCircle(t.x + 18 * ui, t.y - 26 * ui, 4.5 * ui);
        } else if (isApexWindow(t.vy, t.y, this.scale.height)) {
          const pulse = 1 + Math.sin(t.phase * 1.6) * 0.06;
          this.haloGfx.lineStyle(2.5 * ui, 0x67e8f9, 0.88);
          this.haloGfx.strokeCircle(t.x, t.y, (t.radius + 8 * ui) * pulse);
        }
      }
    }

    // Chute ripples, samurai brush strokes, droplets, and shockwaves
    if (this.fxGfx) {
      this.fxGfx.clear();

      for (const rip of this.ripples) {
        const p = rip.lifeMs / rip.maxLifeMs;
        this.fxGfx.lineStyle(2.5 * ui, rip.color, Math.max(0, 1 - p));
        this.fxGfx.strokeCircle(rip.x, rip.y, (12 + p * 34) * ui);
      }

      for (const d of this.droplets) {
        const alpha = Math.max(0, 1 - d.lifeMs / d.maxLifeMs);
        this.fxGfx.fillStyle(d.color, alpha * 0.9);
        this.fxGfx.fillCircle(d.x, d.y, d.r);
      }

      for (const w of this.waves) {
        const p = w.lifeMs / w.maxLifeMs;
        this.fxGfx.lineStyle(4 * ui * (1 - p), w.color, Math.max(0, 0.9 * (1 - p)));
        this.fxGfx.strokeCircle(w.x, w.y, 18 * ui + w.maxRadius * p);
      }

      for (const s of this.strokes) {
        const alpha = Math.max(0, 1 - s.lifeMs / s.maxLifeMs);
        this.fxGfx.lineStyle(12 * ui * alpha, s.color, alpha * 0.82);
        this.fxGfx.lineBetween(s.x1, s.y1, s.x2, s.y2);
        this.fxGfx.lineStyle(4 * ui * alpha, 0xffffff, alpha * 0.95);
        this.fxGfx.lineBetween(s.x1, s.y1, s.x2, s.y2);
      }
    }

    // Blade-bracket cursors & 4-node motion trails
    if (this.cursorGfx) {
      this.cursorGfx.clear();
      for (const p of this.players) {
        const cur = this.cursors.get(p.id);
        if (!cur) continue;
        const stale = inputAdapter.isStale(p.id);
        const alpha = stale ? 0.36 : 0.95;

        for (let t = cur.trail.length - 1; t >= 1; t--) {
          const pt = cur.trail[t];
          const trailAlpha = alpha * ((cur.trail.length - t) / cur.trail.length) * 0.42;
          this.cursorGfx.fillStyle(cur.colorNum, trailAlpha);
          this.cursorGfx.fillCircle(pt.x, pt.y, Math.max(2, (6 - t) * ui));
        }

        const r = (cur.kickMs > 0 ? 19 : 14) * ui;
        this.cursorGfx.lineStyle(3 * ui, 0x0f0804, alpha * 0.9);
        this.cursorGfx.strokeCircle(cur.x, cur.y, r);
        this.cursorGfx.lineStyle(2.4 * ui, cur.colorNum, alpha);
        this.cursorGfx.strokeCircle(cur.x, cur.y, r);

        // Two opposed rotating blade ticks
        for (const offset of [0, Math.PI]) {
          const a = cur.bladeSpin + offset;
          this.cursorGfx.lineBetween(
            cur.x + Math.cos(a) * (r * 0.6),
            cur.y + Math.sin(a) * (r * 0.6),
            cur.x + Math.cos(a) * (r + 8 * ui),
            cur.y + Math.sin(a) * (r + 8 * ui),
          );
        }

        this.cursorGfx.fillStyle(0xffffff, alpha);
        this.cursorGfx.fillCircle(cur.x, cur.y, 3.2 * ui);
      }
    }

    // Bomb crimson edge flash
    if (this.vignetteGfx) {
      this.vignetteGfx.clear();
      if (this.vignetteAlpha > 0.01) {
        const { width, height } = this.scale;
        this.vignetteGfx.lineStyle(22 * ui, 0xef4444, this.vignetteAlpha * 0.55);
        this.vignetteGfx.strokeRect(0, 0, width, height);
      }
    }

    // Live circular sweep around Dojo Clock Medallion
    this.redrawClockDial();
  }

  private redrawPlayerHud(winnerIds: readonly string[] = []): void {
    if (!this.hudGfx) return;
    const ui = this.getUiScale();
    this.hudGfx.clear();

    for (const card of this.hudCards) {
      const isWinner = winnerIds.includes(card.playerId);
      const score = this.scores.get(card.playerId) ?? 0;
      const apexCount = this.apexCounts.get(card.playerId) ?? 0;
      const platter = this.platters.get(card.playerId) ?? EMPTY_PLATTER;

      // Dark wood card surface + colored top stripe
      this.hudGfx.fillStyle(isWinner ? 0x2f2108 : 0x1a0e06, 0.92);
      this.hudGfx.fillRoundedRect(card.x, card.y, card.w, card.h, 10 * ui);
      this.hudGfx.fillStyle(card.colorNum, 0.95);
      this.hudGfx.fillRoundedRect(card.x, card.y, card.w, Math.round(5 * ui), 3 * ui);
      this.hudGfx.lineStyle(
        isWinner ? 3 * ui : 1.5 * ui,
        isWinner ? 0xfde047 : card.colorNum,
        isWinner ? 0.98 : 0.65,
      );
      this.hudGfx.strokeRoundedRect(card.x, card.y, card.w, card.h, 10 * ui);

      card.scoreText.setText(String(score));
      card.apexText.setText(apexCount > 0 ? `${apexCount} APEX` : "5-FRUIT PLATTER");
      card.apexText.setColor(apexCount > 0 ? "#67E8F9" : "#A8A29E");
      card.championText.setVisible(isWinner);

      // 5 miniature Fruit Platter pips (Apple, Pear, Lemon, Orange, Peach)
      const pipRadius = Math.round(5.2 * ui);
      const pipGap = Math.round(16 * ui);
      const pipStartX = card.x + Math.round(20 * ui);
      const pipY = card.y + card.h - Math.round(16 * ui);

      for (let i = 0; i < FRUIT_VARIETY_META.length; i++) {
        const meta = FRUIT_VARIETY_META[i];
        const px = pipStartX + i * pipGap;
        const collected = platter[i];
        this.hudGfx.fillStyle(collected ? meta.color : 0x3b281c, collected ? 1 : 0.75);
        this.hudGfx.fillCircle(px, pipY, pipRadius);
        this.hudGfx.lineStyle(1.2 * ui, collected ? 0xffffff : 0x78553d, collected ? 0.9 : 0.5);
        this.hudGfx.strokeCircle(px, pipY, pipRadius);
      }
    }

    this.redrawClockDial();
  }

  private redrawClockDial(): void {
    if (!this.clockGfx) return;
    const { width } = this.scale;
    const ui = this.getUiScale();
    const cx = width - Math.round(86 * ui);
    const cy = Math.round(74 * ui);
    const outerR = Math.round(40 * ui);
    const total = Math.max(1000, this.durationMs);
    const frac = Phaser.Math.Clamp(this.remainingMs / total, 0, 1);
    const lowTime = this.remainingMs <= 3000;

    this.clockGfx.clear();
    this.clockGfx.fillStyle(0x1a0e06, 0.9);
    this.clockGfx.fillCircle(cx, cy, outerR);
    this.clockGfx.lineStyle(3.5 * ui, 0x442a18, 0.85);
    this.clockGfx.strokeCircle(cx, cy, outerR - 4 * ui);

    if (frac > 0.01) {
      const steps = Math.max(2, Math.round(28 * frac));
      const sweepColor = lowTime ? 0xf87171 : 0xfbbf24;
      this.clockGfx.lineStyle(4 * ui, sweepColor, 0.95);
      this.clockGfx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const ang = -Math.PI / 2 + (i / steps) * frac * Math.PI * 2;
        const rx = cx + Math.cos(ang) * (outerR - 4 * ui);
        const ry = cy + Math.sin(ang) * (outerR - 4 * ui);
        if (i === 0) this.clockGfx.moveTo(rx, ry);
        else this.clockGfx.lineTo(rx, ry);
      }
      this.clockGfx.strokePath();
    }
  }

  private finishRound(): void {
    if (this.finished) return;
    this.finished = true;

    const finalScores = collectRoundScores(this.players, this.scores);
    const winnerIds = findWinnerIds(finalScores);

    for (const t of this.targets) t.sprite.destroy();
    this.targets = [];
    this.strokes = [];
    this.halves.forEach((h) => h.sprite.destroy());
    this.halves = [];
    this.droplets = [];
    this.vignetteAlpha = 0;

    this.redrawPlayerHud(winnerIds);
    this.renderDynamicLayers();
    this.playAudio("fs-round-end", 0.65);

    const { width, height } = this.scale;
    this.drawEndPlaque(width / 2, height * 0.43, winnerIds);

    this.endRound(finalScores);
  }

  private drawEndPlaque(cx: number, cy: number, winnerIds?: readonly string[]): void {
    const ui = this.getUiScale();
    const resolvedWinners = winnerIds ?? findWinnerIds(collectRoundScores(this.players, this.scores));
    const winners = this.players.filter((p) => resolvedWinners.includes(p.id));
    const subtitle =
      winners.length > 1
        ? "TIED HARVEST!"
        : winners.length === 1
          ? `${winners[0].name} CUTS CLEANEST!`
          : "HARVEST COMPLETE!";
    const subColor = winners.length === 1 ? winners[0].color : "#FDE047";

    this.endBannerBg?.destroy();
    this.endTitleText?.destroy();
    this.endSubText?.destroy();

    const plaqueW = Math.round(430 * ui);
    const plaqueH = Math.round(124 * ui);
    this.endBannerBg = this.add.graphics().setDepth(42);
    this.endBannerBg.fillStyle(0x1a0e06, 0.94);
    this.endBannerBg.fillRoundedRect(cx - plaqueW / 2, cy - plaqueH / 2, plaqueW, plaqueH, 16 * ui);
    this.endBannerBg.lineStyle(3 * ui, 0xfbbf24, 0.9);
    this.endBannerBg.strokeRoundedRect(cx - plaqueW / 2, cy - plaqueH / 2, plaqueW, plaqueH, 16 * ui);

    this.endTitleText = this.add
      .text(cx, cy - Math.round(22 * ui), "TIME UP!", {
        color: "#FFFBEB",
        fontSize: `${Math.round(38 * ui)}px`,
        fontStyle: "bold",
        stroke: "#120A05",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(43);

    this.endSubText = this.add
      .text(cx, cy + Math.round(26 * ui), subtitle, {
        color: subColor,
        fontSize: `${Math.round(24 * ui)}px`,
        fontStyle: "bold",
        stroke: "#120A05",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(43);
  }

  private cleanupScene(): void {
    this.scale.off("resize", this.handleResize, this);
    this.tweens.killAll();
    this.time.removeAllEvents();

    for (const t of this.targets) t.sprite.destroy();
    this.targets = [];
    for (const h of this.halves) h.sprite.destroy();
    this.halves = [];
    for (const c of this.callouts) c.label.destroy();
    this.callouts = [];
    for (const card of this.hudCards) {
      card.nameText.destroy();
      card.scoreText.destroy();
      card.apexText.destroy();
      card.championText.destroy();
    }
    this.hudCards = [];
    for (const cur of this.cursors.values()) cur.badge.destroy();
    this.cursors.clear();

    this.bgImage?.destroy();
    this.lanternGfx?.destroy();
    this.moteGfx?.destroy();
    this.railGfx?.destroy();
    this.shadowGfx?.destroy();
    this.haloGfx?.destroy();
    this.fxGfx?.destroy();
    this.hudGfx?.destroy();
    this.clockGfx?.destroy();
    this.cursorGfx?.destroy();
    this.vignetteGfx?.destroy();
    this.clockText?.destroy();
    this.endBannerBg?.destroy();
    this.endTitleText?.destroy();
    this.endSubText?.destroy();
  }
}
