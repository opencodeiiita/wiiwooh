import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import { GameScene } from "./GameScene";
import type { ScenePlayer, SceneScore } from "../types";

export type Point2D = { x: number; y: number };
export type SlashSegment = { x1: number; y1: number; x2: number; y2: number };
export type TargetKind = "fruit" | "golden" | "bomb";
export type WavePattern = "fan" | "cross" | "shower";

export const FRUIT_IDS = [1, 2, 3, 4, 5] as const;
export type FruitId = (typeof FRUIT_IDS)[number];

export const POINTS_PER_FRUIT = 10;
export const POINTS_PER_GOLDEN = 25;
export const COMBO_BONUS_PER_EXTRA = 5;
export const BOMB_PENALTY = 25;
export const MIN_SCORE = -100_000;
export const MAX_SCORE = 100_000;

const MAX_SPLATTERS = 24;
const MAX_PARTICLES = 120;
const ASSET_BASE = "/assets/fruit-slash";
const FONT_PIXEL = '"Press Start 2P", monospace';
const FONT_SANS = '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

const FRUIT_JUICE_COLORS: Record<FruitId, number> = {
  1: 0xe53935, // apple
  2: 0x8bc34a, // pear
  3: 0xfdd835, // lemon
  4: 0xfb8c00, // orange
  5: 0xff8a80, // peach
};

const AUDIO_KEYS = {
  slice: "fs-sfx-slice",
  bomb: "fs-sfx-bomb",
  miss: "fs-sfx-miss",
  tick: "fs-sfx-tick",
  roundEnd: "fs-sfx-round-end",
} as const;

const TEXTURE_KEYS = {
  bg: "fs-bg",
  bomb: "fs-bomb",
  explosion: "fs-explosion",
  slashTrail: "fs-slash-trail",
  fruit: (id: FruitId) => `fs-fruit-${id}`,
  fruitLeft: (id: FruitId) => `fs-fruit-${id}-left`,
  fruitRight: (id: FruitId) => `fs-fruit-${id}-right`,
} as const;

type ActiveTarget = {
  kind: TargetKind;
  fruitId: FruitId | null;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  radius: number;
  sliced: boolean;
  phase: number;
};

type SlicedHalf = {
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  lifeMs: number;
  maxLifeMs: number;
};

type KatanaSlash = SlashSegment & { color: number; width: number; lifeMs: number; maxLifeMs: number };
type ImpactRing = { x: number; y: number; color: number; maxRadius: number; lifeMs: number; maxLifeMs: number };
type JuiceSplatter = {
  x: number;
  y: number;
  color: number;
  blobs: Array<{ dx: number; dy: number; r: number }>;
  lifeMs: number;
  maxLifeMs: number;
};
type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  radius: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
};

type ScoreCard = {
  playerId: string;
  name: string;
  color: string;
  colorNum: number;
  nameText: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
  streakText: Phaser.GameObjects.Text;
  crownText: Phaser.GameObjects.Text;
  lastScore: number;
  bombFlashMs: number;
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
};

type CursorState = { playerId: string; label: Phaser.GameObjects.Text; trail: Point2D[] };

export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(score)));
}

export function parseHexColor(hex: string, fallback = 0x7c8cff): number {
  const cleaned = hex.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? Number.parseInt(cleaned, 16) : fallback;
}

export function toScreenPoint(nx: number, ny: number, width: number, height: number): Point2D {
  const safeX = Number.isFinite(nx) ? Math.max(-1, Math.min(1, nx)) : 0;
  const safeY = Number.isFinite(ny) ? Math.max(-1, Math.min(1, ny)) : 0;
  return { x: ((safeX + 1) / 2) * width, y: ((safeY + 1) / 2) * height };
}

export function computeSlashSegment(px: number, py: number, angle: number, strength: number, scale = 1): SlashSegment {
  const a = Number.isFinite(angle) ? angle : 0;
  const s = Number.isFinite(strength) ? Math.max(0.2, Math.min(1, strength)) : 0.7;
  const halfLen = (95 + 135 * s) * Math.max(0.45, scale);
  const dx = Math.cos(a) * halfLen;
  const dy = Math.sin(a) * halfLen;
  return { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy };
}

export function segmentCircleIntersects(
  cx: number,
  cy: number,
  radius: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): boolean {
  if (radius < 0) return false;
  const segX = x2 - x1;
  const segY = y2 - y1;
  const lenSq = segX * segX + segY * segY;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((cx - x1) * segX + (cy - y1) * segY) / lenSq)) : 0;
  const dx = cx - (x1 + t * segX);
  const dy = cy - (y1 + t * segY);
  return dx * dx + dy * dy <= radius * radius;
}

export function computeSwingScoreDelta(fruitHits: number, bombHits: number, goldenHits = 0): number {
  const fruits = Math.max(0, Math.floor(fruitHits));
  const golden = Math.max(0, Math.floor(goldenHits));
  const bombs = Math.max(0, Math.floor(bombHits));
  const totalFruitHits = fruits + golden;
  const comboBonus = totalFruitHits >= 2 ? (totalFruitHits - 1) * COMBO_BONUS_PER_EXTRA : 0;
  return fruits * POINTS_PER_FRUIT + golden * POINTS_PER_GOLDEN + comboBonus - bombs * BOMB_PENALTY;
}

export function computeLaunchVelocity(
  startX: number,
  startY: number,
  peakX: number,
  peakY: number,
  gravity: number,
): { vx: number; vy: number; timeToPeak: number } {
  const g = Math.max(100, gravity);
  const rise = Math.max(40, startY - peakY);
  const vy = -Math.sqrt(2 * g * rise);
  const timeToPeak = -vy / g;
  return { vx: (peakX - startX) / Math.max(0.2, timeToPeak), vy, timeToPeak };
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  if (clamped < 10_000) return `${(clamped / 1000).toFixed(1)}s`;
  const totalSec = Math.ceil(clamped / 1000);
  return `${Math.floor(totalSec / 60)}:${(totalSec % 60).toString().padStart(2, "0")}`;
}

export function buildFinalScores(players: readonly ScenePlayer[], scores: ReadonlyMap<string, number>): SceneScore[] {
  return players.map((p) => ({ playerId: p.id, score: clampScore(scores.get(p.id) ?? 0) }));
}

export function formatComboBanner(totalFruitHits: number, delta: number, goldenHits = 0): string {
  if (goldenHits > 0 && totalFruitHits >= 2) return `GOLDEN ${totalFruitHits}x +${delta}!`;
  if (goldenHits > 0) return `GOLDEN +${delta}!`;
  if (totalFruitHits >= 4) return `${totalFruitHits}x BLITZ! +${delta}`;
  if (totalFruitHits === 3) return `3x TRIPLE! +${delta}`;
  if (totalFruitHits === 2) return `2x DOUBLE! +${delta}`;
  return `+${delta}`;
}

export class FruitSlashScene extends GameScene {
  private scores = new Map<string, number>();
  private streaks = new Map<string, number>();
  private targets: ActiveTarget[] = [];
  private halves: SlicedHalf[] = [];
  private slashes: KatanaSlash[] = [];
  private impactRings: ImpactRing[] = [];
  private splatters: JuiceSplatter[] = [];
  private particles: Particle[] = [];
  private scoreCards: ScoreCard[] = [];
  private cursors = new Map<string, CursorState>();

  private bgImage?: Phaser.GameObjects.Image;
  private vignetteGraphics?: Phaser.GameObjects.Graphics;
  private boardGraphics?: Phaser.GameObjects.Graphics;
  private fxGraphics?: Phaser.GameObjects.Graphics;
  private cursorGraphics?: Phaser.GameObjects.Graphics;
  private hudGraphics?: Phaser.GameObjects.Graphics;
  private timerText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private flashRect?: Phaser.GameObjects.Rectangle;
  private endOverlay?: Phaser.GameObjects.Container;

  private remainingMs = 0;
  private totalDurationMs = 60_000;
  private spawnCooldownMs = 0;
  private hitStopMs = 0;
  private waveIndex = 0;
  private lastTickSecond = -1;
  private currentLeaderId: string | null = null;
  private finished = false;
  private frenzyShown = false;

  constructor() {
    super("FruitSlash");
  }

  override init(): void {
    super.init();
    this.scores.clear();
    this.streaks.clear();
    this.targets = [];
    this.halves = [];
    this.slashes = [];
    this.impactRings = [];
    this.splatters = [];
    this.particles = [];
    this.scoreCards = [];
    this.cursors.clear();
    this.bgImage = undefined;
    this.vignetteGraphics = undefined;
    this.boardGraphics = undefined;
    this.fxGraphics = undefined;
    this.cursorGraphics = undefined;
    this.hudGraphics = undefined;
    this.timerText = undefined;
    this.statusText = undefined;
    this.flashRect = undefined;
    this.endOverlay = undefined;
    this.totalDurationMs = Math.max(1_000, this.durationMs);
    this.remainingMs = this.totalDurationMs;
    this.spawnCooldownMs = 180;
    this.hitStopMs = 0;
    this.waveIndex = 0;
    this.lastTickSecond = -1;
    this.currentLeaderId = null;
    this.finished = false;
    this.frenzyShown = false;
  }

  preload(): void {
    this.loadImageIfMissing(TEXTURE_KEYS.bg, `${ASSET_BASE}/background.png`);
    this.loadImageIfMissing(TEXTURE_KEYS.bomb, `${ASSET_BASE}/sprites/bomb.png`);
    this.loadImageIfMissing(TEXTURE_KEYS.explosion, `${ASSET_BASE}/sprites/explosion.png`);
    this.loadImageIfMissing(TEXTURE_KEYS.slashTrail, `${ASSET_BASE}/sprites/slash-trail.png`);
    for (const id of FRUIT_IDS) {
      this.loadImageIfMissing(TEXTURE_KEYS.fruit(id), `${ASSET_BASE}/sprites/fruit-${id}.png`);
      this.loadImageIfMissing(TEXTURE_KEYS.fruitLeft(id), `${ASSET_BASE}/sprites/fruit-${id}-left.png`);
      this.loadImageIfMissing(TEXTURE_KEYS.fruitRight(id), `${ASSET_BASE}/sprites/fruit-${id}-right.png`);
    }
    this.loadAudioIfMissing(AUDIO_KEYS.slice, `${ASSET_BASE}/audio/slice.ogg`);
    this.loadAudioIfMissing(AUDIO_KEYS.bomb, `${ASSET_BASE}/audio/bomb.ogg`);
    this.loadAudioIfMissing(AUDIO_KEYS.miss, `${ASSET_BASE}/audio/miss.ogg`);
    this.loadAudioIfMissing(AUDIO_KEYS.tick, `${ASSET_BASE}/audio/tick.ogg`);
    this.loadAudioIfMissing(AUDIO_KEYS.roundEnd, `${ASSET_BASE}/audio/round-end.ogg`);
  }

  create(): void {
    inputAdapter.drainActions();
    this.totalDurationMs = Math.max(1_000, this.durationMs);
    this.remainingMs = this.totalDurationMs;

    for (const p of this.players) {
      this.scores.set(p.id, 0);
      this.streaks.set(p.id, 0);
    }

    const { width: W, height: H } = this.scale;
    if (this.textures.exists(TEXTURE_KEYS.bg)) {
      this.bgImage = this.add.image(W / 2, H / 2, TEXTURE_KEYS.bg).setDepth(0);
    }
    this.vignetteGraphics = this.add.graphics().setDepth(2);
    this.boardGraphics = this.add.graphics().setDepth(5);
    this.fxGraphics = this.add.graphics().setDepth(24);
    this.cursorGraphics = this.add.graphics().setDepth(40);
    this.flashRect = this.add.rectangle(W / 2, H / 2, W, H, 0xff3b30, 0).setDepth(45);
    this.hudGraphics = this.add.graphics().setDepth(50);

    this.timerText = this.add
      .text(W - 98, 40, formatCountdown(this.remainingMs), {
        fontFamily: FONT_MONO,
        fontSize: "26px",
        fontStyle: "bold",
        color: "#F2F4F8",
      })
      .setOrigin(0.5)
      .setDepth(55);

    this.statusText = this.add
      .text(W - 98, 80, "", {
        fontFamily: FONT_PIXEL,
        fontSize: "12px",
        color: "#FBBF24",
        stroke: "#090C14",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(55)
      .setAlpha(0);

    this.layoutBackground();
    this.rebuildPlayerWidgets();
    this.layoutHud();

    this.scale.on("resize", this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  override update(_time: number, delta: number): void {
    if (this.finished) return;

    const dtMs = Math.min(Math.max(Number.isFinite(delta) ? delta : 16, 0), 100);
    this.syncPlayers();

    this.remainingMs = Math.max(0, this.remainingMs - dtMs);
    this.handleCountdownTicks();
    this.processActions();

    // Brief tactile hit-stop on big combos/bombs pauses target motion while keeping HUD/timer smooth.
    const motionDtMs = this.hitStopMs > 0 ? dtMs * 0.15 : dtMs;
    if (this.hitStopMs > 0) this.hitStopMs = Math.max(0, this.hitStopMs - dtMs);
    const dt = motionDtMs / 1000;

    if (this.remainingMs > 600) {
      this.spawnCooldownMs -= dtMs;
      if (this.spawnCooldownMs <= 0) this.spawnWave();
    }

    this.updateTargets(dt);
    this.updateHalves(dt, motionDtMs);
    this.updateEffects(dt, dtMs);
    this.renderBoardLayer();
    this.renderEffects();
    this.renderCursors();
    this.renderHud(dtMs);

    if (this.remainingMs <= 0) this.finishRound();
  }

  private loadImageIfMissing(key: string, path: string): void {
    if (!this.textures.exists(key)) this.load.image(key, path);
  }

  private loadAudioIfMissing(key: string, path: string): void {
    if (!this.cache.audio.exists(key)) this.load.audio(key, path);
  }

  private playSfx(key: string, volume = 0.5): void {
    try {
      if (this.sound && this.cache?.audio?.exists(key)) this.sound.play(key, { volume });
    } catch {
      // Ignore autoplay lock or headless audio unavailability.
    }
  }

  private getUiScale(): number {
    return Math.max(0.65, Math.min(1.25, Math.min(this.scale.width / 1280, this.scale.height / 720)));
  }

  private getGravity(): number {
    return Math.max(500, this.scale.height * 1.15);
  }

  private isFrenzy(): boolean {
    return 1 - this.remainingMs / this.totalDurationMs >= 0.72;
  }

  private layoutBackground(): void {
    const { width: W, height: H } = this.scale;
    if (this.bgImage) {
      this.bgImage.setPosition(W / 2, H / 2);
      this.bgImage.setScale(Math.max(W / (this.bgImage.width || 1920), H / (this.bgImage.height || 1080)));
    }
    if (this.vignetteGraphics) {
      this.vignetteGraphics.clear();
      this.vignetteGraphics.fillStyle(0x090c14, 0.14);
      this.vignetteGraphics.fillRect(0, 0, W, H);
      this.vignetteGraphics.fillStyle(0x090c14, 0.32);
      this.vignetteGraphics.fillRect(0, 0, W, 74);
      this.vignetteGraphics.fillRect(0, H - 90, W, 90);
    }
    if (this.flashRect) {
      this.flashRect.setPosition(W / 2, H / 2);
      this.flashRect.setSize(W, H);
    }
  }

  private syncPlayers(): void {
    const current = this.players;
    const changed =
      current.length !== this.scoreCards.length ||
      current.some((p, i) => p.id !== this.scoreCards[i]?.playerId);
    for (const p of current) {
      if (!this.scores.has(p.id)) this.scores.set(p.id, 0);
      if (!this.streaks.has(p.id)) this.streaks.set(p.id, 0);
    }
    if (changed) {
      this.rebuildPlayerWidgets();
      this.layoutHud();
    }
  }

  private rebuildPlayerWidgets(): void {
    for (const c of this.scoreCards) {
      c.nameText.destroy();
      c.scoreText.destroy();
      c.streakText.destroy();
      c.crownText.destroy();
    }
    this.scoreCards = [];
    for (const cur of this.cursors.values()) cur.label.destroy();
    this.cursors.clear();

    for (const p of this.players) {
      this.scoreCards.push({
        playerId: p.id,
        name: p.name,
        color: p.color,
        colorNum: parseHexColor(p.color),
        nameText: this.add
          .text(0, 0, p.name, { fontFamily: FONT_SANS, fontSize: "14px", fontStyle: "bold", color: p.color })
          .setOrigin(0, 0.5)
          .setDepth(55),
        scoreText: this.add
          .text(0, 0, String(this.scores.get(p.id) ?? 0), {
            fontFamily: FONT_MONO,
            fontSize: "24px",
            fontStyle: "bold",
            color: "#F2F4F8",
          })
          .setOrigin(1, 0.5)
          .setDepth(55),
        streakText: this.add
          .text(0, 0, "", { fontFamily: FONT_MONO, fontSize: "11px", fontStyle: "bold", color: "#FBBF24" })
          .setOrigin(0, 0.5)
          .setDepth(55)
          .setVisible(false),
        crownText: this.add
          .text(0, 0, "★", { fontFamily: FONT_SANS, fontSize: "14px", color: "#FBBF24" })
          .setOrigin(0.5)
          .setDepth(56)
          .setVisible(false),
        lastScore: this.scores.get(p.id) ?? 0,
        bombFlashMs: 0,
        cardX: 0,
        cardY: 0,
        cardW: 170,
        cardH: 54,
      });

      this.cursors.set(p.id, {
        playerId: p.id,
        label: this.add
          .text(0, 0, p.name, {
            fontFamily: FONT_SANS,
            fontSize: "12px",
            fontStyle: "bold",
            color: p.color,
            stroke: "#090C14",
            strokeThickness: 3,
          })
          .setOrigin(0.5, 1)
          .setDepth(42)
          .setVisible(false),
        trail: [],
      });
    }
  }

  private layoutHud(): void {
    const { width: W, height: H } = this.scale;
    this.timerText?.setPosition(W - 98, 40);
    this.statusText?.setPosition(W - 98, 80);

    const count = this.scoreCards.length;
    if (count === 0) return;

    const gap = 14;
    const cardW = Math.max(128, Math.min(210, Math.floor((W - 48 - gap * (count - 1)) / count)));
    const cardH = 56;
    const startX = (W - (count * cardW + (count - 1) * gap)) / 2;
    const cardY = H - cardH - 18;

    this.scoreCards.forEach((card, i) => {
      card.cardX = startX + i * (cardW + gap);
      card.cardY = cardY;
      card.cardW = cardW;
      card.cardH = cardH;
      card.nameText.setPosition(card.cardX + 24, card.cardY + 20);
      card.streakText.setPosition(card.cardX + 24, card.cardY + 39);
      card.scoreText.setPosition(card.cardX + cardW - 14, card.cardY + cardH / 2);
      card.crownText.setPosition(card.cardX + cardW - 10, card.cardY + 11);
    });
  }

  private handleResize(): void {
    if (this.finished && this.endOverlay) {
      this.endOverlay.setPosition(this.scale.width / 2, this.scale.height / 2);
    }
    this.layoutBackground();
    this.layoutHud();
  }

  private showStatusBanner(text: string, color: string, persist = false): void {
    if (!this.statusText) return;
    this.statusText.setText(text).setColor(color).setAlpha(1).setScale(1);
    this.tweens?.add({
      targets: this.statusText,
      scale: { from: 0.85, to: 1.12 },
      duration: 240,
      yoyo: true,
      onComplete: () => {
        if (!persist) this.statusText?.setAlpha(0);
      },
    });
  }

  private handleCountdownTicks(): void {
    if (!this.frenzyShown && this.isFrenzy() && this.remainingMs > 1_200) {
      this.frenzyShown = true;
      this.showStatusBanner("FRENZY!", "#FBBF24", true);
    }
    if (this.remainingMs > 0 && this.remainingMs <= 5_000) {
      const sec = Math.ceil(this.remainingMs / 1000);
      if (sec !== this.lastTickSecond) {
        this.lastTickSecond = sec;
        this.playSfx(AUDIO_KEYS.tick, 0.45);
        if (this.timerText) {
          this.tweens?.add({ targets: this.timerText, scale: { from: 1.24, to: 1 }, duration: 180, ease: "Quad.easeOut" });
        }
      }
    }
  }

  private processActions(): void {
    const { width: W, height: H } = this.scale;
    const uiScale = this.getUiScale();

    for (const action of inputAdapter.drainActions()) {
      if (action.kind !== "swing") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;

      const ptr = inputAdapter.getPointer(action.playerId) ?? { x: 0, y: 0 };
      const origin = toScreenPoint(ptr.x, ptr.y, W, H);
      const seg = computeSlashSegment(origin.x, origin.y, action.angle, action.strength, uiScale);
      const colorNum = parseHexColor(player.color);
      const strength = Number.isFinite(action.strength) ? Math.max(0.25, Math.min(1, action.strength)) : 0.75;

      this.slashes.push({ ...seg, color: colorNum, width: (10 + 10 * strength) * uiScale, lifeMs: 260, maxLifeMs: 260 });

      let fruitHits = 0;
      let goldenHits = 0;
      let bombHits = 0;
      let hitSumX = 0;
      let hitSumY = 0;

      for (const target of this.targets) {
        if (target.sliced) continue;
        if (!segmentCircleIntersects(target.x, target.y, target.radius, seg.x1, seg.y1, seg.x2, seg.y2)) continue;

        target.sliced = true;
        hitSumX += target.x;
        hitSumY += target.y;

        if (target.kind === "bomb") {
          bombHits++;
          this.detonateBomb(target);
        } else if (target.fruitId !== null) {
          const isGolden = target.kind === "golden";
          if (isGolden) goldenHits++;
          else fruitHits++;
          this.sliceFruit(target, target.fruitId, action.angle, isGolden ? 0xfbbf24 : colorNum, isGolden);
        }
      }

      const totalHits = fruitHits + goldenHits + bombHits;
      if (totalHits === 0) {
        this.streaks.set(player.id, 0);
        this.playSfx(AUDIO_KEYS.miss, 0.25);
        continue;
      }

      const totalFruits = fruitHits + goldenHits;
      const delta = computeSwingScoreDelta(fruitHits, bombHits, goldenHits);
      this.scores.set(player.id, clampScore((this.scores.get(player.id) ?? 0) + delta));

      if (bombHits > 0) {
        this.streaks.set(player.id, 0);
        this.hitStopMs = 40;
        const card = this.scoreCards.find((c) => c.playerId === player.id);
        if (card) card.bombFlashMs = 450;
        this.playSfx(AUDIO_KEYS.bomb, 0.65);
      } else {
        this.streaks.set(player.id, (this.streaks.get(player.id) ?? 0) + totalFruits);
        if (totalFruits >= 3 || goldenHits > 0) this.hitStopMs = 35;
        this.playSfx(AUDIO_KEYS.slice, 0.55);
      }

      const popupX = hitSumX / totalHits;
      const popupY = hitSumY / totalHits - 22;
      if ((totalFruits >= 2 || goldenHits > 0) && bombHits === 0) {
        this.impactRings.push({
          x: popupX,
          y: popupY + 14,
          color: 0xfbbf24,
          maxRadius: (goldenHits > 0 ? 110 : 95) * uiScale,
          lifeMs: 320,
          maxLifeMs: 320,
        });
      }
      this.spawnScorePopup(popupX, popupY, delta, totalFruits, bombHits, goldenHits, player.color);
      this.checkLeadChange();
    }
  }

  private checkLeadChange(): void {
    if (this.players.length < 2) return;
    let bestId: string | null = null;
    let bestScore = 0;
    let tied = false;

    for (const p of this.players) {
      const s = this.scores.get(p.id) ?? 0;
      if (s > bestScore) {
        bestScore = s;
        bestId = p.id;
        tied = false;
      } else if (s === bestScore && bestScore > 0) {
        tied = true;
      }
    }

    if (bestId && !tied && bestId !== this.currentLeaderId) {
      const prev = this.currentLeaderId;
      this.currentLeaderId = bestId;
      if (prev !== null) {
        const leader = this.players.find((p) => p.id === bestId);
        if (leader) this.showStatusBanner(`${leader.name} TAKES THE LEAD!`, leader.color, this.isFrenzy());
      }
    }
  }

  private sliceFruit(
    target: ActiveTarget,
    fruitId: FruitId,
    swingAngle: number,
    sparkColor: number,
    isGolden: boolean,
  ): void {
    const { x, y, vx, vy } = target;
    const scale = target.sprite.scaleX;
    const uiScale = this.getUiScale();
    target.sprite.destroy();

    const juiceColor = isGolden ? 0xfbbf24 : FRUIT_JUICE_COLORS[fruitId];
    const blobs = [{ dx: 0, dy: 0, r: (16 + Math.random() * 10) * uiScale }];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = (12 + Math.random() * 26) * uiScale;
      blobs.push({ dx: Math.cos(a) * dist, dy: Math.sin(a) * dist, r: (4 + Math.random() * 7) * uiScale });
    }
    this.splatters.push({ x, y, color: juiceColor, blobs, lifeMs: 2_600, maxLifeMs: 2_600 });
    if (this.splatters.length > MAX_SPLATTERS) this.splatters.shift();

    this.impactRings.push({ x, y, color: sparkColor, maxRadius: 62 * uiScale, lifeMs: 210, maxLifeMs: 210 });

    const perpX = -Math.sin(swingAngle);
    const perpY = Math.cos(swingAngle);
    const splitSpeed = 135 * uiScale;
    const leftKey = TEXTURE_KEYS.fruitLeft(fruitId);
    const rightKey = TEXTURE_KEYS.fruitRight(fruitId);

    if (this.textures.exists(leftKey) && this.textures.exists(rightKey)) {
      const makeHalf = (key: string, dir: -1 | 1) => {
        const sprite = this.add.image(x, y, key).setScale(scale).setRotation(swingAngle).setDepth(14);
        if (isGolden) sprite.setTint(0xffe066);
        this.halves.push({
          sprite,
          x,
          y,
          vx: vx + dir * perpX * splitSpeed,
          vy: vy + dir * perpY * splitSpeed - 85,
          spin: dir * 4.4,
          lifeMs: 900,
          maxLifeMs: 900,
        });
      };
      makeHalf(leftKey, -1);
      makeHalf(rightKey, 1);
    }

    if (this.textures.exists(TEXTURE_KEYS.slashTrail)) {
      const spark = this.add
        .image(x, y, TEXTURE_KEYS.slashTrail)
        .setScale(scale * 0.75)
        .setRotation(swingAngle)
        .setTint(sparkColor)
        .setDepth(26);
      this.tweens?.add({
        targets: spark,
        scale: scale * 1.4,
        alpha: 0,
        duration: 220,
        ease: "Quad.easeOut",
        onComplete: () => spark.destroy(),
      });
    }

    const dropCount = isGolden ? 16 : 11;
    for (let i = 0; i < dropCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 240;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(a) * spd + vx * 0.25,
        vy: Math.sin(a) * spd - 70,
        gravity: 680,
        radius: 3.5 + Math.random() * 4.5,
        color: juiceColor,
        lifeMs: 420 + Math.random() * 220,
        maxLifeMs: 640,
      });
    }
  }

  private detonateBomb(target: ActiveTarget): void {
    const { x, y } = target;
    const scale = target.sprite.scaleX;
    target.sprite.destroy();

    this.impactRings.push({ x, y, color: 0xff5a5f, maxRadius: 115 * this.getUiScale(), lifeMs: 340, maxLifeMs: 340 });
    if (this.textures.exists(TEXTURE_KEYS.explosion)) {
      const boom = this.add.image(x, y, TEXTURE_KEYS.explosion).setScale(scale * 0.65).setDepth(28);
      this.tweens?.add({
        targets: boom,
        scale: scale * 1.85,
        alpha: 0,
        duration: 400,
        ease: "Cubic.easeOut",
        onComplete: () => boom.destroy(),
      });
    }

    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 130 + Math.random() * 290;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        gravity: 380,
        radius: 3.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? 0xff6b35 : 0xffd166,
        lifeMs: 460 + Math.random() * 200,
        maxLifeMs: 660,
      });
    }

    this.cameras?.main?.shake?.(240, 0.014);
    if (this.flashRect) {
      this.flashRect.setAlpha(0.3);
      this.tweens?.add({ targets: this.flashRect, alpha: 0, duration: 260, ease: "Quad.easeOut" });
    }
  }

  private pushParticle(p: Particle): void {
    this.particles.push(p);
    if (this.particles.length > MAX_PARTICLES) this.particles.shift();
  }

  private spawnScorePopup(
    x: number,
    y: number,
    delta: number,
    totalFruits: number,
    bombHits: number,
    goldenHits: number,
    playerColor: string,
  ): void {
    const label = bombHits > 0 ? `${delta} BOOM!` : formatComboBanner(totalFruits, delta, goldenHits);
    const color = bombHits > 0 ? "#FF5A5F" : totalFruits >= 2 || goldenHits > 0 ? "#FBBF24" : playerColor;
    const popup = this.add
      .text(x, y, label, {
        fontFamily: FONT_MONO,
        fontSize: totalFruits >= 2 || bombHits > 0 || goldenHits > 0 ? "24px" : "21px",
        fontStyle: "bold",
        color,
        stroke: "#090C14",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(48);

    this.tweens?.add({
      targets: popup,
      y: y - 62,
      scale: { from: 1.2, to: 1 },
      alpha: 0,
      duration: 720,
      ease: "Cubic.easeOut",
      onComplete: () => popup.destroy(),
    });
  }

  private spawnWave(): void {
    const { width: W, height: H } = this.scale;
    const frenzy = this.isFrenzy();
    const pattern: WavePattern = frenzy ? "shower" : this.waveIndex % 3 === 1 ? "cross" : "fan";
    this.waveIndex++;

    const count = Math.min(6, (frenzy ? 4 : 3) + Math.floor(Math.max(0, this.players.length - 1) * 0.4));
    const activeBombs = this.targets.filter((t) => !t.sliced && t.kind === "bomb").length;
    const spawnBomb = this.waveIndex > 1 && activeBombs < 2 && Math.random() < (frenzy ? 0.35 : 0.28);
    const spawnGolden = this.waveIndex >= 2 && (this.waveIndex % 3 === 0 || (frenzy && Math.random() < 0.35));

    for (let i = 0; i < count; i++) {
      const kind: TargetKind =
        spawnBomb && i === count - 1 ? "bomb" : spawnGolden && i === 0 ? "golden" : "fruit";
      const frac = (i + 0.5) / count;
      let startX = (0.16 + frac * 0.68) * W;
      let peakX = startX + (W * 0.5 - startX) * 0.35;
      let peakY = H * (0.2 + Math.random() * 0.22);

      if (pattern === "fan") {
        // Lined up along a smooth arc built for satisfying multi-fruit katana sweeps.
        peakX = (0.22 + frac * 0.56) * W;
        peakY = H * (0.22 + Math.abs(frac - 0.5) * 0.28);
      } else if (pattern === "cross") {
        const fromLeft = i % 2 === 0;
        startX = fromLeft ? W * (0.14 + Math.random() * 0.14) : W * (0.72 + Math.random() * 0.14);
        peakX = fromLeft ? W * (0.55 + Math.random() * 0.22) : W * (0.23 + Math.random() * 0.22);
      }

      this.spawnTarget(kind, startX, H + 54 + i * 18, peakX, peakY);
    }

    this.spawnCooldownMs = (frenzy ? 680 : 1_020) + Math.random() * 240;
  }

  private spawnTarget(kind: TargetKind, startX: number, startY: number, peakX: number, peakY: number): void {
    const uiScale = this.getUiScale();
    const { vx, vy } = computeLaunchVelocity(startX, startY, peakX, peakY, this.getGravity());
    const fruitId: FruitId | null =
      kind === "bomb" ? null : FRUIT_IDS[Math.floor(Math.random() * FRUIT_IDS.length)];
    const key = fruitId !== null ? TEXTURE_KEYS.fruit(fruitId) : TEXTURE_KEYS.bomb;
    const spriteScale = (kind === "bomb" ? 0.68 : kind === "golden" ? 0.84 : 0.78) * uiScale;

    const sprite = this.add.image(startX, startY, key).setScale(spriteScale).setDepth(kind === "bomb" ? 16 : 15);
    if (kind === "golden") sprite.setTint(0xffe066);

    this.targets.push({
      kind,
      fruitId,
      sprite,
      x: startX,
      y: startY,
      vx,
      vy,
      spin: (Math.random() < 0.5 ? -1 : 1) * (1.4 + Math.random() * 2.2),
      radius: (kind === "bomb" ? 48 : kind === "golden" ? 60 : 56) * uiScale,
      sliced: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private updateTargets(dt: number): void {
    const gravity = this.getGravity();
    const kept: ActiveTarget[] = [];

    for (const target of this.targets) {
      if (target.sliced) continue;
      target.vy += gravity * dt;
      target.x += target.vx * dt;
      target.y += target.vy * dt;
      target.phase += dt * 8;
      target.sprite.setPosition(target.x, target.y);
      target.sprite.rotation += target.spin * dt;

      if (target.kind === "bomb" && Math.random() < 0.4) {
        this.pushParticle({
          x: target.x + (Math.random() - 0.5) * 16,
          y: target.y - target.radius * 0.72,
          vx: (Math.random() - 0.5) * 75,
          vy: -45 - Math.random() * 60,
          gravity: 220,
          radius: 2.8,
          color: Math.random() < 0.5 ? 0xffd166 : 0xff5a5f,
          lifeMs: 220,
          maxLifeMs: 220,
        });
      } else if (target.kind === "golden" && Math.random() < 0.45) {
        this.pushParticle({
          x: target.x + (Math.random() - 0.5) * 32,
          y: target.y + (Math.random() - 0.5) * 32,
          vx: (Math.random() - 0.5) * 40,
          vy: -30 - Math.random() * 40,
          gravity: 80,
          radius: 3,
          color: 0xfef08a,
          lifeMs: 280,
          maxLifeMs: 280,
        });
      }

      if (target.y > this.scale.height + 130 && target.vy > 0) {
        target.sprite.destroy();
        continue;
      }
      kept.push(target);
    }
    this.targets = kept;
  }

  private updateHalves(dt: number, dtMs: number): void {
    const gravity = this.getGravity();
    const kept: SlicedHalf[] = [];
    for (const h of this.halves) {
      h.lifeMs -= dtMs;
      if (h.lifeMs <= 0) {
        h.sprite.destroy();
        continue;
      }
      h.vy += gravity * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.sprite.setPosition(h.x, h.y);
      h.sprite.rotation += h.spin * dt;
      h.sprite.setAlpha(Math.min(1, h.lifeMs / (h.maxLifeMs * 0.5)));
      kept.push(h);
    }
    this.halves = kept;
  }

  private updateEffects(dt: number, dtMs: number): void {
    this.slashes = this.slashes.filter((s) => (s.lifeMs -= dtMs) > 0);
    this.impactRings = this.impactRings.filter((r) => (r.lifeMs -= dtMs) > 0);
    this.splatters = this.splatters.filter((sp) => (sp.lifeMs -= dtMs) > 0);
    this.particles = this.particles.filter((p) => {
      p.lifeMs -= dtMs;
      if (p.lifeMs <= 0) return false;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return true;
    });
  }

  private renderBoardLayer(): void {
    const g = this.boardGraphics;
    if (!g) return;
    g.clear();

    for (const sp of this.splatters) {
      g.fillStyle(sp.color, Math.min(0.45, (sp.lifeMs / sp.maxLifeMs) * 0.55));
      for (const b of sp.blobs) g.fillCircle(sp.x + b.dx, sp.y + b.dy, b.r);
    }
    for (const t of this.targets) {
      if (t.sliced) continue;
      g.fillStyle(0x000000, 0.24);
      g.fillCircle(t.x + 8, t.y + 11, t.radius * 0.72);
    }
  }

  private renderEffects(): void {
    const g = this.fxGraphics;
    if (!g) return;
    g.clear();

    // Glowing amber arena border during FRENZY!
    if (this.isFrenzy()) {
      const pulse = 0.28 + 0.2 * Math.sin(this.remainingMs * 0.012);
      g.lineStyle(6, 0xfbbf24, pulse);
      g.strokeRoundedRect(4, 4, this.scale.width - 8, this.scale.height - 8, 8);
    }

    for (const t of this.targets) {
      if (t.sliced) continue;
      if (t.kind === "bomb") {
        const pulse = 0.25 + 0.2 * Math.sin(t.phase);
        g.lineStyle(3.5, 0xff5a5f, pulse + 0.3);
        g.strokeCircle(t.x, t.y, t.radius * (1.02 + 0.07 * Math.sin(t.phase)));
      } else if (t.kind === "golden") {
        const pulse = 0.35 + 0.25 * Math.sin(t.phase);
        g.lineStyle(3.5, 0xfbbf24, pulse + 0.35);
        g.strokeCircle(t.x, t.y, t.radius * (1.04 + 0.08 * Math.sin(t.phase)));
      }
    }

    for (const ring of this.impactRings) {
      const p = 1 - ring.lifeMs / ring.maxLifeMs;
      g.lineStyle(4 * (1 - p), ring.color, 0.85 * (1 - p));
      g.strokeCircle(ring.x, ring.y, 14 + ring.maxRadius * p);
    }

    for (const s of this.slashes) {
      const ratio = Math.max(0, s.lifeMs / s.maxLifeMs);
      const midX = (s.x1 + s.x2) / 2;
      const midY = (s.y1 + s.y2) / 2;
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const drawBlade = (halfW: number, color: number, alpha: number) => {
        if (typeof g.fillTriangle === "function") {
          g.fillStyle(color, alpha);
          g.fillTriangle(s.x1, s.y1, midX + nx * halfW, midY + ny * halfW, s.x2, s.y2);
          g.fillTriangle(s.x1, s.y1, midX - nx * halfW, midY - ny * halfW, s.x2, s.y2);
        } else {
          g.lineStyle(halfW * 2, color, alpha);
          g.lineBetween(s.x1, s.y1, s.x2, s.y2);
        }
      };
      drawBlade(s.width * 1.15 * ratio, s.color, 0.34 * ratio);
      drawBlade(s.width * 0.58 * ratio, s.color, 0.88 * ratio);
      drawBlade(s.width * 0.24 * ratio, 0xffffff, 0.96 * ratio);
    }

    for (const p of this.particles) {
      const ratio = Math.max(0, p.lifeMs / p.maxLifeMs);
      g.fillStyle(p.color, ratio);
      g.fillCircle(p.x, p.y, p.radius * (0.4 + 0.6 * ratio));
    }
  }

  private renderCursors(): void {
    const g = this.cursorGraphics;
    if (!g) return;
    g.clear();

    const { width: W, height: H } = this.scale;
    for (const p of this.players) {
      const cursor = this.cursors.get(p.id);
      const ptr = inputAdapter.getPointer(p.id);
      if (!ptr || !cursor) {
        cursor?.label.setVisible(false);
        continue;
      }

      const pt = toScreenPoint(ptr.x, ptr.y, W, H);
      const stale = inputAdapter.isStale(p.id);
      const alpha = stale ? 0.3 : 0.95;
      const colorNum = parseHexColor(p.color);

      cursor.trail.push(pt);
      if (cursor.trail.length > 8) cursor.trail.shift();
      if (!stale && cursor.trail.length > 1) {
        for (let i = 1; i < cursor.trail.length; i++) {
          const frac = i / cursor.trail.length;
          g.lineStyle(5 * frac, colorNum, 0.4 * frac);
          g.lineBetween(cursor.trail[i - 1].x, cursor.trail[i - 1].y, cursor.trail[i].x, cursor.trail[i].y);
        }
      }

      g.lineStyle(2.5, colorNum, alpha);
      g.strokeCircle(pt.x, pt.y, 14);
      g.fillStyle(colorNum, alpha);
      g.fillCircle(pt.x, pt.y, 3.5);
      g.lineBetween(pt.x - 20, pt.y, pt.x - 10, pt.y);
      g.lineBetween(pt.x + 10, pt.y, pt.x + 20, pt.y);
      g.lineBetween(pt.x, pt.y - 20, pt.x, pt.y - 10);
      g.lineBetween(pt.x, pt.y + 10, pt.x, pt.y + 20);
      cursor.label.setPosition(pt.x, pt.y - 22).setAlpha(alpha).setVisible(true);
    }
  }

  private renderHud(dtMs: number): void {
    const g = this.hudGraphics;
    if (!g) return;
    g.clear();

    const ratio = Math.max(0, Math.min(1, this.remainingMs / this.totalDurationMs));
    const urgent = this.remainingMs <= 5_000;
    const timerColor = urgent ? 0xff5a5f : ratio < 0.28 ? 0xf59e0b : 0x7c8cff;

    const pillW = 160;
    const pillH = 44;
    const pillX = this.scale.width - pillW - 18;
    g.fillStyle(0x121624, 0.9);
    g.fillRoundedRect(pillX, 18, pillW, pillH, 12);
    g.lineStyle(2, timerColor, 0.95);
    g.strokeRoundedRect(pillX, 18, pillW, pillH, 12);
    g.fillStyle(timerColor, 0.9);
    g.fillRoundedRect(pillX + 10, 56, Math.max(0, (pillW - 20) * ratio), 3, 2);

    this.timerText?.setText(formatCountdown(this.remainingMs)).setColor(urgent ? "#FF5A5F" : "#F2F4F8");

    const topScore = Math.max(...this.scoreCards.map((c) => this.scores.get(c.playerId) ?? 0), -Infinity);
    for (const card of this.scoreCards) {
      const score = this.scores.get(card.playerId) ?? 0;
      const streak = this.streaks.get(card.playerId) ?? 0;
      const isLeader = this.scoreCards.length > 1 && topScore > 0 && score === topScore;
      if (card.bombFlashMs > 0) card.bombFlashMs = Math.max(0, card.bombFlashMs - dtMs);

      g.fillStyle(card.bombFlashMs > 0 ? 0x3b1219 : 0x121624, 0.9);
      g.fillRoundedRect(card.cardX, card.cardY, card.cardW, card.cardH, 12);
      g.lineStyle(isLeader || card.bombFlashMs > 0 ? 2.5 : 1.5, card.bombFlashMs > 0 ? 0xff5a5f : card.colorNum, isLeader ? 1 : 0.8);
      g.strokeRoundedRect(card.cardX, card.cardY, card.cardW, card.cardH, 12);
      g.fillStyle(card.colorNum, 1);
      g.fillCircle(card.cardX + 13, card.cardY + 20, 5);

      card.crownText.setVisible(isLeader);
      if (streak >= 2) card.streakText.setText(`${streak}x streak`).setVisible(true);
      else card.streakText.setVisible(false);

      if (score !== card.lastScore) {
        card.lastScore = score;
        card.scoreText.setText(String(score));
        this.tweens?.add({ targets: card.scoreText, scale: { from: 1.34, to: 1 }, duration: 180, ease: "Back.easeOut" });
      }
    }
  }

  private finishRound(): void {
    if (this.finished) return;
    this.finished = true;
    const finalScores = buildFinalScores(this.players, this.scores);
    this.playSfx(AUDIO_KEYS.roundEnd, 0.6);
    this.endRound(finalScores);
    this.showEndOverlay(finalScores);
  }

  private showEndOverlay(finalScores: SceneScore[]): void {
    const ranked = [...finalScores]
      .map((s) => ({ ...s, player: this.players.find((p) => p.id === s.playerId) }))
      .sort((a, b) => b.score - a.score);

    const boxW = 420;
    const boxH = 128 + ranked.length * 34;
    const panel = this.add.graphics();
    panel.fillStyle(0x0e111b, 0.94);
    panel.fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 18);
    panel.lineStyle(2, 0x7c8cff, 0.95);
    panel.strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 18);

    const children: Phaser.GameObjects.GameObject[] = [
      panel,
      this.add.text(0, -boxH / 2 + 34, "TIME'S UP!", { fontFamily: FONT_PIXEL, fontSize: "22px", color: "#F2F4F8" }).setOrigin(0.5),
    ];

    let headline = "Round complete";
    let headlineColor = "#8A94A8";
    if (ranked.length > 0) {
      const best = ranked[0].score;
      const winners = ranked.filter((r) => r.score === best && r.player);
      if (winners.length === 1 && winners[0].player) {
        headline = `${winners[0].player.name} wins with ${best} pts!`;
        headlineColor = winners[0].player.color;
      } else if (winners.length > 1) {
        headline = `Tie (${winners.map((w) => w.player!.name).join(" & ")}) · ${best} pts`;
        headlineColor = "#FBBF24";
      }
    }
    children.push(
      this.add
        .text(0, -boxH / 2 + 70, headline, { fontFamily: FONT_SANS, fontSize: "17px", fontStyle: "bold", color: headlineColor })
        .setOrigin(0.5),
    );

    const topScore = ranked[0]?.score ?? 0;
    ranked.forEach((entry, i) => {
      const y = -boxH / 2 + 108 + i * 34;
      const label = `${entry.score === topScore && topScore > 0 ? "★ " : `${i + 1}. `}${entry.player?.name ?? entry.playerId}`;
      children.push(
        this.add
          .text(-boxW / 2 + 32, y, label, {
            fontFamily: FONT_SANS,
            fontSize: "15px",
            fontStyle: "bold",
            color: entry.player?.color ?? "#F2F4F8",
          })
          .setOrigin(0, 0.5),
        this.add
          .text(boxW / 2 - 32, y, `${entry.score} pts`, {
            fontFamily: FONT_MONO,
            fontSize: "16px",
            fontStyle: "bold",
            color: entry.score < 0 ? "#FF5A5F" : "#F2F4F8",
          })
          .setOrigin(1, 0.5),
      );
    });

    this.endOverlay = this.add.container(this.scale.width / 2, this.scale.height / 2, children).setDepth(70);
  }

  private handleShutdown(): void {
    this.scale?.off?.("resize", this.handleResize, this);
    this.time?.removeAllEvents?.();
    this.tweens?.killAll?.();
    for (const t of this.targets) t.sprite.destroy();
    for (const h of this.halves) h.sprite.destroy();
    for (const c of this.scoreCards) {
      c.nameText.destroy();
      c.scoreText.destroy();
      c.streakText.destroy();
      c.crownText.destroy();
    }
    for (const cur of this.cursors.values()) cur.label.destroy();
    this.targets = [];
    this.halves = [];
    this.scoreCards = [];
    this.cursors.clear();
    this.slashes = [];
    this.impactRings = [];
    this.splatters = [];
    this.particles = [];
    this.endOverlay?.destroy(true);
    this.endOverlay = undefined;
  }
}
