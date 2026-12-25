import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer, SceneScore } from "../types";
import { GameScene } from "./GameScene";

export type TargetKind = "normal" | "bonus" | "penalty";

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface HitCandidate {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  radius: number;
  depth: number;
  resolved: boolean;
}

export interface ShotHitResult {
  target: HitCandidate;
  distance: number;
  bullseye: boolean;
}

export interface ShotScoreDelta {
  delta: number;
  nextStreak: number;
  streakBonus: number;
  label: string;
}

export interface SafeBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  mockSafeX: number;
  mockSafeY: number;
}

interface ActiveTarget {
  id: number;
  kind: TargetKind;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  vy: number;
  bobPhase: number;
  bobAmp: number;
  radius: number;
  targetScale: number;
  depth: number;
  spawnedAt: number;
  lifetimeMs: number;
  resolved: boolean;
  sprite: Phaser.GameObjects.Image;
  aura?: Phaser.GameObjects.Arc;
  shadow: Phaser.GameObjects.Ellipse;
}

interface ReticleView {
  playerId: string;
  colorHex: string;
  colorInt: number;
  graphics: Phaser.GameObjects.Graphics;
  tag: Phaser.GameObjects.Text;
  x: number;
  y: number;
  recoil: number;
  lockLerp: number;
  visible: boolean;
}

interface ScoreCardView {
  playerId: string;
  colorHex: string;
  colorInt: number;
  bg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
  streakText: Phaser.GameObjects.Text;
  crown: Phaser.GameObjects.Text;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  isActive: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

interface ImpactRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  lineWidth: number;
  life: number;
  maxLife: number;
}

interface ShotMark {
  x: number;
  y: number;
  color: number;
  life: number;
  maxLife: number;
}

interface HitMarker {
  x: number;
  y: number;
  color: number;
  size: number;
  life: number;
  maxLife: number;
}

export const TARGET_RUSH_ASSETS = {
  background: { key: "tr-bg", path: "/assets/target-rush/background.png" },
  sprites: {
    normal: { key: "tr-normal", path: "/assets/target-rush/sprites/target-normal.png" },
    normalHit: { key: "tr-normal-hit", path: "/assets/target-rush/sprites/target-normal-hit.png" },
    normalMiss: { key: "tr-normal-miss", path: "/assets/target-rush/sprites/target-normal-miss.png" },
    bonus: { key: "tr-bonus", path: "/assets/target-rush/sprites/target-bonus.png" },
    bonusHit: { key: "tr-bonus-hit", path: "/assets/target-rush/sprites/target-bonus-hit.png" },
    bonusMiss: { key: "tr-bonus-miss", path: "/assets/target-rush/sprites/target-bonus-miss.png" },
    penalty: { key: "tr-penalty", path: "/assets/target-rush/sprites/target-penalty.png" },
    penaltyHit: { key: "tr-penalty-hit", path: "/assets/target-rush/sprites/target-penalty-hit.png" },
    penaltyMiss: { key: "tr-penalty-miss", path: "/assets/target-rush/sprites/target-penalty-miss.png" },
    fireFlash: { key: "tr-fire-flash", path: "/assets/target-rush/sprites/fire-flash.png" },
  },
  audio: {
    fire: { key: "tr-sfx-fire", path: "/assets/target-rush/audio/fire.ogg" },
    hit: { key: "tr-sfx-hit", path: "/assets/target-rush/audio/hit.ogg" },
    bonus: { key: "tr-sfx-bonus", path: "/assets/target-rush/audio/bonus.ogg" },
    penalty: { key: "tr-sfx-penalty", path: "/assets/target-rush/audio/penalty.ogg" },
    tick: { key: "tr-sfx-tick", path: "/assets/target-rush/audio/tick.ogg" },
    roundEnd: { key: "tr-sfx-round-end", path: "/assets/target-rush/audio/round-end.ogg" },
  },
} as const;

export const NORMAL_SCORE = 10;
export const NORMAL_BULLSEYE_SCORE = 15;
export const BONUS_SCORE = 25;
export const BONUS_BULLSEYE_SCORE = 35;
export const PENALTY_SCORE = -15;
export const STREAK_THRESHOLD = 3;
export const STREAK_BONUS = 5;
export const BULLSEYE_RATIO = 0.36;
export const MAX_SCORE = 100_000;
export const MIN_SCORE = 0;

const BG_NATURAL_W = 1920;
const BG_NATURAL_H = 1080;
const FRENZY_REMAINING_RATIO = 0.28;
const MAX_ACTIVE_TARGETS = 8;
const MAX_ACTIVE_TARGETS_FRENZY = 11;
const MAX_SPARKS = 160;
const MAX_SHOT_MARKS = 24;
const HIT_STOP_MS = 24;
const EXPIRY_WARN_MS = 650;

export function clampScore(raw: number): number {
  if (!Number.isFinite(raw)) return MIN_SCORE;
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(raw)));
}

export function parseHexColor(color: string, fallback = 0x38bdf8): number {
  const cleaned = color.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  return Number.parseInt(cleaned, 16);
}

export function toScreenPoint(nx: number, ny: number, width: number, height: number): ScreenPoint | null {
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }
  const cx = Math.max(-1, Math.min(1, nx));
  const cy = Math.max(-1, Math.min(1, ny));
  return {
    x: ((cx + 1) * 0.5) * width,
    y: ((cy + 1) * 0.5) * height,
  };
}

export function computeSafeBounds(width: number, height: number): SafeBounds {
  const padX = Math.max(84, width * 0.08);
  const minY = Math.max(106, height * 0.16);
  const maxY = Math.max(minY + 120, height - 126);
  return {
    minX: padX,
    maxX: Math.max(padX + 120, width - padX),
    minY,
    maxY,
    mockSafeX: Math.min(width * 0.42, 390),
    mockSafeY: Math.min(height * 0.30, 195),
  };
}

export function isInsideMockOverlay(x: number, y: number, bounds: SafeBounds): boolean {
  return x < bounds.mockSafeX && y < bounds.mockSafeY;
}

export function resolveShotHit<T extends HitCandidate>(
  targets: readonly T[],
  shotX: number,
  shotY: number,
): (ShotHitResult & { target: T }) | null {
  if (!Number.isFinite(shotX) || !Number.isFinite(shotY)) return null;
  let best: (ShotHitResult & { target: T }) | null = null;
  for (const target of targets) {
    if (target.resolved) continue;
    const dx = shotX - target.x;
    const dy = shotY - target.y;
    const dist = Math.hypot(dx, dy);
    if (dist > target.radius) continue;
    if (
      !best ||
      target.depth > best.target.depth ||
      (target.depth === best.target.depth && dist < best.distance)
    ) {
      best = {
        target,
        distance: dist,
        bullseye: target.kind !== "penalty" && dist <= target.radius * BULLSEYE_RATIO,
      };
    }
  }
  return best;
}

export function computeShotScoreDelta(
  kind: TargetKind,
  bullseye: boolean,
  currentStreak: number,
): ShotScoreDelta {
  if (kind === "penalty") {
    return {
      delta: PENALTY_SCORE,
      nextStreak: 0,
      streakBonus: 0,
      label: `PENALTY ${PENALTY_SCORE}`,
    };
  }
  const nextStreak = Math.max(0, Math.floor(currentStreak)) + 1;
  const streakBonus = nextStreak >= STREAK_THRESHOLD ? STREAK_BONUS : 0;

  if (kind === "bonus") {
    const base = bullseye ? BONUS_BULLSEYE_SCORE : BONUS_SCORE;
    const total = base + streakBonus;
    const prefix = bullseye ? "GOLDEN BULLSEYE!" : nextStreak >= STREAK_THRESHOLD ? `${nextStreak}x BONUS!` : "BONUS!";
    return {
      delta: total,
      nextStreak,
      streakBonus,
      label: `${prefix} +${total}`,
    };
  }

  const base = bullseye ? NORMAL_BULLSEYE_SCORE : NORMAL_SCORE;
  const total = base + streakBonus;
  const prefix = bullseye
    ? "BULLSEYE!"
    : nextStreak >= STREAK_THRESHOLD
      ? `${nextStreak}x STREAK!`
      : "";
  return {
    delta: total,
    nextStreak,
    streakBonus,
    label: prefix ? `${prefix} +${total}` : `+${total}`,
  };
}

export function rollTargetKind(rand: number, frenzy: boolean): TargetKind {
  const r = Math.max(0, Math.min(0.9999, rand));
  if (frenzy) {
    if (r < 0.28) return "bonus";
    if (r < 0.42) return "penalty";
    return "normal";
  }
  if (r < 0.20) return "bonus";
  if (r < 0.35) return "penalty";
  return "normal";
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  return `${(clamped / 1000).toFixed(1)}s`;
}

export function computeAccuracyPercent(hits: number, shots: number): number {
  if (!Number.isFinite(hits) || !Number.isFinite(shots) || shots <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Math.max(0, hits) / shots) * 100)));
}

export function formatPlayerStats(hits: number, shots: number, bullseyes: number): string {
  if (shots <= 0) return "—";
  const acc = computeAccuracyPercent(hits, shots);
  return bullseyes > 0 ? `${acc}% acc · ${bullseyes}◎` : `${acc}% acc`;
}

export function formatPodiumSubtitle(
  ranked: ReadonlyArray<{ score: number; player?: ScenePlayer }>,
): string {
  if (ranked.length === 0) return "Round complete!";
  const topScore = ranked[0].score;
  const winners = ranked.filter((r) => r.score === topScore);
  if (winners.length > 1) {
    return topScore === 0 ? "All tied at 0 pts!" : `Tie at ${topScore} pts!`;
  }
  return `${winners[0].player?.name ?? "Winner"} wins with ${topScore} pts!`;
}

export function buildFinalScores(
  players: readonly ScenePlayer[],
  scores: ReadonlyMap<string, number>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: clampScore(scores.get(p.id) ?? 0),
  }));
}

export class TargetRushScene extends GameScene {
  private bgImage?: Phaser.GameObjects.Image;
  private frenzyBorder?: Phaser.GameObjects.Graphics;
  private penaltyBorder?: Phaser.GameObjects.Graphics;
  private fxGraphics?: Phaser.GameObjects.Graphics;
  private timerBg?: Phaser.GameObjects.Graphics;
  private timerText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private leadBanner?: Phaser.GameObjects.Text;
  private podiumGroup?: Phaser.GameObjects.Container;

  private activeTargets: ActiveTarget[] = [];
  private reticles = new Map<string, ReticleView>();
  private scoreCards = new Map<string, ScoreCardView>();
  private scores = new Map<string, number>();
  private streaks = new Map<string, number>();
  private shotsFired = new Map<string, number>();
  private shotsHit = new Map<string, number>();
  private bullseyes = new Map<string, number>();
  private sparks: SparkParticle[] = [];
  private rings: ImpactRing[] = [];
  private shotMarks: ShotMark[] = [];
  private hitMarkers: HitMarker[] = [];

  private spawnTimer?: Phaser.Time.TimerEvent;
  private roundTimer?: Phaser.Time.TimerEvent;
  private resizeHandler?: () => void;

  private nextTargetId = 1;
  private remainingMs = 0;
  private lastTickSecond = -1;
  private frenzyActive = false;
  private hitStopRemainingMs = 0;
  private penaltyFlashMs = 0;
  private currentLeaderId: string | null = null;
  private finished = false;
  private elapsedMs = 0;

  constructor() {
    super("TargetRush");
  }

  override init(): void {
    super.init();
    this.activeTargets = [];
    this.reticles.clear();
    this.scoreCards.clear();
    this.scores.clear();
    this.streaks.clear();
    this.shotsFired.clear();
    this.shotsHit.clear();
    this.bullseyes.clear();
    this.sparks = [];
    this.rings = [];
    this.shotMarks = [];
    this.hitMarkers = [];
    this.nextTargetId = 1;
    this.remainingMs = this.durationMs;
    this.lastTickSecond = -1;
    this.frenzyActive = false;
    this.hitStopRemainingMs = 0;
    this.penaltyFlashMs = 0;
    this.currentLeaderId = null;
    this.finished = false;
    this.elapsedMs = 0;
  }

  preload(): void {
    this.loadImageIfMissing(TARGET_RUSH_ASSETS.background.key, TARGET_RUSH_ASSETS.background.path);
    for (const sprite of Object.values(TARGET_RUSH_ASSETS.sprites)) {
      this.loadImageIfMissing(sprite.key, sprite.path);
    }
    for (const audio of Object.values(TARGET_RUSH_ASSETS.audio)) {
      if (!this.cache?.audio?.exists(audio.key)) {
        this.load.audio(audio.key, audio.path);
      }
    }
  }

  create(): void {
    const { width: W, height: H } = this.scale;
    this.remainingMs = Math.max(1000, this.durationMs);

    this.bgImage = this.add.image(W * 0.5, H * 0.5, TARGET_RUSH_ASSETS.background.key).setDepth(0);
    this.layoutBackground(W, H);

    this.fxGraphics = this.add.graphics().setDepth(35);
    this.frenzyBorder = this.add.graphics().setDepth(45);
    this.penaltyBorder = this.add.graphics().setDepth(46);

    this.buildTopRightHud(W);
    this.buildPlayerHudAndReticles(W, H);

    this.spawnInitialTargets();

    this.spawnTimer = this.time.addEvent({
      delay: 640,
      loop: true,
      callback: this.handleSpawnTick,
      callbackScope: this,
    });

    this.roundTimer = this.time.delayedCall(this.remainingMs, () => {
      this.finishRound();
    });

    this.resizeHandler = () => this.handleResize();
    this.scale.on("resize", this.resizeHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);
  }

  override update(_time: number, delta: number): void {
    if (this.finished) {
      this.updateParticlesAndRings(delta);
      this.updateBorders(delta);
      return;
    }

    const clampedDelta = Math.min(Math.max(delta, 0), 80);
    this.elapsedMs += clampedDelta;
    this.remainingMs = Math.max(0, this.remainingMs - clampedDelta);

    this.updateCountdownAndFrenzy();
    this.updateBorders(clampedDelta);
    this.updateReticles(clampedDelta);
    this.drainFireActions();

    if (this.hitStopRemainingMs > 0) {
      this.hitStopRemainingMs = Math.max(0, this.hitStopRemainingMs - clampedDelta);
    } else {
      this.updateTargets(clampedDelta);
    }

    this.updateParticlesAndRings(clampedDelta);

    if (this.remainingMs <= 0) {
      this.finishRound();
    }
  }

  private loadImageIfMissing(key: string, path: string): void {
    if (!this.textures?.exists(key)) {
      this.load.image(key, path);
    }
  }

  private layoutBackground(W: number, H: number): void {
    if (!this.bgImage) return;
    const scale = Math.max(W / BG_NATURAL_W, H / BG_NATURAL_H);
    this.bgImage.setPosition(W * 0.5, H * 0.5).setScale(scale);
  }

  private buildTopRightHud(W: number): void {
    const pillW = 148;
    const pillH = 46;
    const cx = W - 98;
    const cy = 40;

    this.timerBg = this.add.graphics().setDepth(60);
    this.drawTimerPill(cx, cy, pillW, pillH, 0x38bdf8, 1);

    this.timerText = this.add
      .text(cx, cy - 3, formatCountdown(this.remainingMs), {
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: "23px",
        fontStyle: "bold",
        color: "#f8fafc",
      })
      .setOrigin(0.5)
      .setDepth(61);

    this.statusText = this.add
      .text(cx, cy + 35, "TARGET RUSH", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#cbd5e1",
        letterSpacing: 1.5,
      })
      .setOrigin(0.5)
      .setDepth(61);

    this.leadBanner = this.add
      .text(cx, cy + 57, "", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fde047",
        stroke: "#0f172a",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(62);
  }

  private drawTimerPill(
    cx: number,
    cy: number,
    w: number,
    h: number,
    strokeColor: number,
    progress = 1,
  ): void {
    if (!this.timerBg) return;
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const left = cx - w * 0.5;
    const top = cy - h * 0.5;

    this.timerBg.clear();
    this.timerBg.fillStyle(0x0b1220, 0.88);
    this.timerBg.fillRoundedRect(left, top, w, h, 14);

    const barW = w - 24;
    const barH = 3.5;
    const barX = left + 12;
    const barY = top + h - 8.5;
    this.timerBg.fillStyle(0x1e293b, 0.9);
    this.timerBg.fillRoundedRect(barX, barY, barW, barH, 2);
    if (clampedProgress > 0.01) {
      this.timerBg.fillStyle(strokeColor, 0.95);
      this.timerBg.fillRoundedRect(barX, barY, Math.max(4, barW * clampedProgress), barH, 2);
    }

    this.timerBg.lineStyle(2.4, strokeColor, 0.95);
    this.timerBg.strokeRoundedRect(left, top, w, h, 14);
  }

  private buildPlayerHudAndReticles(W: number, H: number): void {
    const players = this.players;
    const count = Math.max(1, players.length);
    const gap = 14;
    const cardW = Math.min(210, Math.max(132, (W - 48 - gap * (count - 1)) / count));
    const cardH = 58;
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (W - totalW) * 0.5;
    const cardY = H - cardH - 16;

    players.forEach((player, idx) => {
      const colorInt = parseHexColor(player.color);
      this.scores.set(player.id, 0);
      this.streaks.set(player.id, 0);
      this.shotsFired.set(player.id, 0);
      this.shotsHit.set(player.id, 0);
      this.bullseyes.set(player.id, 0);

      const boxX = startX + idx * (cardW + gap);
      const bg = this.add.graphics().setDepth(60);
      this.drawScoreCardBg(bg, boxX, cardY, cardW, cardH, colorInt, false, false);

      const nameText = this.add
        .text(boxX + 14, cardY + 11, `● ${player.name}`, {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "14px",
          fontStyle: "bold",
          color: player.color || "#f8fafc",
        })
        .setDepth(61);

      const streakText = this.add
        .text(boxX + 14, cardY + 34, "", {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "12px",
          fontStyle: "bold",
          color: "#fbbf24",
        })
        .setDepth(61);

      const scoreText = this.add
        .text(boxX + cardW - 14, cardY + cardH * 0.52, "0", {
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "26px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(1, 0.5)
        .setDepth(61);

      const crown = this.add
        .text(boxX + cardW - 10, cardY + 6, "★", {
          fontSize: "15px",
          color: "#facc15",
        })
        .setOrigin(1, 0)
        .setVisible(false)
        .setDepth(62);

      this.scoreCards.set(player.id, {
        playerId: player.id,
        colorHex: player.color,
        colorInt,
        bg,
        nameText,
        scoreText,
        streakText,
        crown,
        boxX,
        boxY: cardY,
        boxW: cardW,
        boxH: cardH,
        isActive: false,
      });

      const reticleGraphics = this.add.graphics().setDepth(55);
      const reticleTag = this.add
        .text(W * 0.5, H * 0.5, player.name, {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#ffffff",
          backgroundColor: "#0f172acc",
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 1)
        .setDepth(56)
        .setVisible(false);

      this.reticles.set(player.id, {
        playerId: player.id,
        colorHex: player.color,
        colorInt,
        graphics: reticleGraphics,
        tag: reticleTag,
        x: W * 0.5,
        y: H * 0.5,
        recoil: 0,
        lockLerp: 0,
        visible: false,
      });
    });
  }

  private drawScoreCardBg(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    accent: number,
    isLeader: boolean,
    isActive = false,
    flashColor?: number,
  ): void {
    g.clear();
    g.fillStyle(flashColor ?? 0x0b1220, flashColor ? 0.92 : isActive ? 0.9 : 0.82);
    g.fillRoundedRect(x, y, w, h, 14);

    const barColor = isLeader ? 0xfacc15 : accent;
    g.fillStyle(barColor, isLeader || isActive ? 0.95 : 0.45);
    g.fillRoundedRect(x + 12, y + 3, Math.max(16, w - 24), 3, 2);

    g.lineStyle(
      isLeader ? 2.8 : isActive ? 2.2 : 1.6,
      barColor,
      isLeader ? 1 : isActive ? 0.95 : 0.55,
    );
    g.strokeRoundedRect(x, y, w, h, 14);
  }

  private spawnInitialTargets(): void {
    this.spawnTarget("normal");
    this.spawnTarget("normal");
    this.spawnTarget("bonus");
  }

  private handleSpawnTick(): void {
    if (this.finished) return;
    const cap = this.frenzyActive ? MAX_ACTIVE_TARGETS_FRENZY : MAX_ACTIVE_TARGETS;
    if (this.activeTargets.length >= cap) return;

    const kind = rollTargetKind(Math.random(), this.frenzyActive);
    this.spawnTarget(kind);

    if (this.frenzyActive && this.activeTargets.length < cap && Math.random() < 0.6) {
      this.spawnTarget(rollTargetKind(Math.random(), true));
    }
  }

  private spawnTarget(kind: TargetKind): ActiveTarget {
    const { width: W, height: H } = this.scale;
    const bounds = computeSafeBounds(W, H);

    const targetScale = kind === "bonus" ? 0.34 : kind === "penalty" ? 0.38 : 0.41;
    const radius = kind === "bonus" ? 44 : kind === "penalty" ? 48 : 52;
    const spriteHalf = 128 * targetScale;

    const pos = this.pickSafeSpawnPosition(bounds, radius * 2.5);
    const shouldDrift = kind === "bonus" || this.frenzyActive || Math.random() < 0.48;
    const speed = kind === "bonus" ? 145 : kind === "penalty" ? 55 : 72;
    const angle = Math.random() * Math.PI * 2;
    const vx = shouldDrift ? Math.cos(angle) * speed * (this.frenzyActive ? 1.25 : 1) : 0;
    const vy = shouldDrift && kind !== "bonus" ? Math.sin(angle) * speed * 0.45 : 0;

    const lifetimeMs =
      kind === "bonus"
        ? this.frenzyActive
          ? 2400
          : 2900
        : kind === "penalty"
          ? 3400
          : this.frenzyActive
            ? 2900
            : 3600;

    const id = this.nextTargetId++;
    const depth = 20 + (id % 10) * 0.01;
    const textureKey =
      kind === "bonus"
        ? TARGET_RUSH_ASSETS.sprites.bonus.key
        : kind === "penalty"
          ? TARGET_RUSH_ASSETS.sprites.penalty.key
          : TARGET_RUSH_ASSETS.sprites.normal.key;

    const shadow = this.add
      .ellipse(pos.x, pos.y + spriteHalf * 0.94, radius * 1.35, 13, 0x020617, 0.34)
      .setDepth(depth - 0.5);

    let aura: Phaser.GameObjects.Arc | undefined;
    if (kind === "bonus" || kind === "penalty") {
      const auraColor = kind === "bonus" ? 0xfacc15 : 0xf43f5e;
      aura = this.add
        .circle(pos.x, pos.y, radius * 1.04, auraColor, kind === "bonus" ? 0.14 : 0.12)
        .setStrokeStyle(2, auraColor, 0.65)
        .setDepth(depth - 0.25);
    }

    const sprite = this.add
      .image(pos.x, pos.y, textureKey)
      .setScale(0.08)
      .setDepth(depth);

    this.tweens.add({
      targets: sprite,
      scale: targetScale,
      duration: 190,
      ease: "Back.easeOut",
    });

    const target: ActiveTarget = {
      id,
      kind,
      x: pos.x,
      y: pos.y,
      baseY: pos.y,
      vx,
      vy,
      bobPhase: Math.random() * Math.PI * 2,
      bobAmp: kind === "bonus" ? 14 : 5,
      radius,
      targetScale,
      depth,
      spawnedAt: this.elapsedMs,
      lifetimeMs,
      resolved: false,
      sprite,
      aura,
      shadow,
    };

    this.activeTargets.push(target);
    return target;
  }

  private pickSafeSpawnPosition(bounds: SafeBounds, minGap: number): ScreenPoint {
    let best: ScreenPoint = {
      x: (bounds.minX + bounds.maxX) * 0.5,
      y: (bounds.minY + bounds.maxY) * 0.5,
    };
    let bestClearance = -1;

    for (let attempt = 0; attempt < 24; attempt++) {
      const x = bounds.minX + Math.random() * Math.max(40, bounds.maxX - bounds.minX);
      const y = bounds.minY + Math.random() * Math.max(40, bounds.maxY - bounds.minY);
      if (isInsideMockOverlay(x, y, bounds)) continue;
      if (x > bounds.maxX - 120 && y < bounds.minY + 75) continue;

      let clearance = Number.POSITIVE_INFINITY;
      for (const existing of this.activeTargets) {
        if (existing.resolved) continue;
        const dist = Math.hypot(x - existing.x, y - existing.y);
        if (dist < clearance) clearance = dist;
      }
      if (clearance >= minGap) return { x, y };
      if (clearance > bestClearance) {
        bestClearance = clearance;
        best = { x, y };
      }
    }
    return best;
  }

  private updateCountdownAndFrenzy(): void {
    const { width: W } = this.scale;
    const ratio = this.durationMs > 0 ? Math.max(0, Math.min(1, this.remainingMs / this.durationMs)) : 0;

    if (this.timerText) {
      this.timerText.setText(formatCountdown(this.remainingMs));
    }

    const nowFrenzy = ratio <= FRENZY_REMAINING_RATIO && this.remainingMs > 0;
    if (nowFrenzy && !this.frenzyActive) {
      this.frenzyActive = true;
      if (this.statusText) {
        this.statusText.setText("FRENZY!").setColor("#fbbf24");
      }
      if (this.timerText) this.timerText.setColor("#fda4af");
    }

    const pillColor = this.frenzyActive ? 0xf43f5e : ratio <= 0.5 ? 0xf59e0b : 0x38bdf8;
    this.drawTimerPill(W - 98, 40, 148, 46, pillColor, ratio);

    const wholeSec = Math.ceil(this.remainingMs / 1000);
    if (wholeSec > 0 && wholeSec <= 5 && wholeSec !== this.lastTickSecond) {
      this.lastTickSecond = wholeSec;
      this.playSound(TARGET_RUSH_ASSETS.audio.tick.key, 0.42);
    }
  }

  private updateBorders(deltaMs: number): void {
    const { width: W, height: H } = this.scale;

    if (this.frenzyBorder) {
      this.frenzyBorder.clear();
      if (this.frenzyActive && !this.finished) {
        const pulse = 0.4 + 0.3 * Math.sin(this.elapsedMs * 0.011);
        this.frenzyBorder.lineStyle(7, 0xf59e0b, pulse);
        this.frenzyBorder.strokeRect(3.5, 3.5, W - 7, H - 7);
      }
    }

    if (this.penaltyBorder) {
      this.penaltyBorder.clear();
      if (this.penaltyFlashMs > 0) {
        this.penaltyFlashMs = Math.max(0, this.penaltyFlashMs - deltaMs);
        const alpha = (this.penaltyFlashMs / 240) * 0.72;
        this.penaltyBorder.lineStyle(12, 0xf43f5e, alpha);
        this.penaltyBorder.strokeRect(6, 6, W - 12, H - 12);
      }
    }
  }

  private updateReticles(deltaMs: number): void {
    const { width: W, height: H } = this.scale;

    for (const player of this.players) {
      const view = this.reticles.get(player.id);
      if (!view) continue;

      const ptr = inputAdapter.getPointer(player.id);
      const stale = inputAdapter.isStale(player.id);
      const isActive = Boolean(ptr) && !stale;
      const card = this.scoreCards.get(player.id);
      if (card && card.isActive !== isActive) {
        card.isActive = isActive;
        this.drawScoreCardBg(
          card.bg,
          card.boxX,
          card.boxY,
          card.boxW,
          card.boxH,
          card.colorInt,
          card.crown.visible,
          isActive,
        );
      }
      view.recoil = Math.max(0, view.recoil - deltaMs * 0.015);

      if (!ptr) {
        view.visible = false;
        view.graphics.clear();
        view.tag.setVisible(false);
        continue;
      }

      const pt = toScreenPoint(ptr.x, ptr.y, W, H);
      if (!pt) continue;

      view.visible = true;
      view.x = pt.x;
      view.y = pt.y;

      const hovered = !stale ? resolveShotHit(this.activeTargets, pt.x, pt.y) : null;
      const targetLock = hovered ? 1 : 0;
      view.lockLerp += (targetLock - view.lockLerp) * Math.min(1, deltaMs * 0.025);

      const alpha = stale ? 0.32 : 0.96;
      const baseRadius = 20 - view.lockLerp * 3.5 + view.recoil * 10;
      const tick = 10 - view.lockLerp * 1.5 + view.recoil * 4;
      const accentColor =
        hovered?.target.kind === "penalty"
          ? 0xf43f5e
          : hovered?.target.kind === "bonus" || hovered?.bullseye
            ? 0xfacc15
            : view.colorInt;

      const g = view.graphics;
      g.clear();
      g.lineStyle(4.5, 0x020617, alpha * 0.85);
      g.strokeCircle(pt.x, pt.y, baseRadius);
      g.lineStyle(2.6, accentColor, alpha);
      g.strokeCircle(pt.x, pt.y, baseRadius);

      if (hovered) {
        const outerPulse = baseRadius + 6.5 + Math.sin(this.elapsedMs * 0.018) * 1.8;
        g.lineStyle(1.6, accentColor, alpha * 0.58);
        g.strokeCircle(pt.x, pt.y, outerPulse);
      }

      const gap = 6 + view.recoil * 3;
      g.lineStyle(4, 0x020617, alpha * 0.8);
      g.lineBetween(pt.x - baseRadius - tick, pt.y, pt.x - gap, pt.y);
      g.lineBetween(pt.x + gap, pt.y, pt.x + baseRadius + tick, pt.y);
      g.lineBetween(pt.x, pt.y - baseRadius - tick, pt.x, pt.y - gap);
      g.lineBetween(pt.x, pt.y + gap, pt.x, pt.y + baseRadius + tick);

      g.lineStyle(2.4, accentColor, alpha);
      g.lineBetween(pt.x - baseRadius - tick, pt.y, pt.x - gap, pt.y);
      g.lineBetween(pt.x + gap, pt.y, pt.x + baseRadius + tick, pt.y);
      g.lineBetween(pt.x, pt.y - baseRadius - tick, pt.x, pt.y - gap);
      g.lineBetween(pt.x, pt.y + gap, pt.x, pt.y + baseRadius + tick);

      g.fillStyle(0xffffff, alpha);
      g.fillCircle(pt.x, pt.y, hovered?.bullseye ? 3.5 : 2.8);

      view.tag
        .setPosition(pt.x, pt.y - baseRadius - 10)
        .setAlpha(alpha)
        .setVisible(true);
    }
  }

  private drainFireActions(): void {
    const actions = inputAdapter.drainActions();
    if (actions.length === 0) return;
    const { width: W, height: H } = this.scale;

    for (const action of actions) {
      if (action.kind !== "fire") continue;
      const pt = toScreenPoint(action.x, action.y, W, H);
      if (!pt) continue;

      this.shotsFired.set(action.playerId, (this.shotsFired.get(action.playerId) ?? 0) + 1);

      const player = this.players.find((p) => p.id === action.playerId);
      const colorInt = player ? parseHexColor(player.color) : 0x38bdf8;
      const reticle = this.reticles.get(action.playerId);
      if (reticle) {
        reticle.recoil = 1;
      }

      this.playSound(TARGET_RUSH_ASSETS.audio.fire.key, 0.36);
      this.spawnFireFlash(pt.x, pt.y, colorInt);

      const hit = resolveShotHit(this.activeTargets, pt.x, pt.y);
      if (hit) {
        this.handleTargetHit(hit.target, hit.bullseye, action.playerId, colorInt, pt.x, pt.y);
      } else {
        this.handleShotMiss(action.playerId, pt.x, pt.y, colorInt);
      }
    }
  }

  private spawnFireFlash(x: number, y: number, colorInt: number): void {
    const flash = this.add
      .image(x, y, TARGET_RUSH_ASSETS.sprites.fireFlash.key)
      .setScale(0.22)
      .setAngle(Math.random() * 360)
      .setTint(colorInt)
      .setDepth(52);

    this.tweens.add({
      targets: flash,
      scale: 0.44,
      alpha: 0,
      duration: 140,
      ease: "Cubic.easeOut",
      onComplete: () => flash.destroy(),
    });
  }

  private handleTargetHit(
    target: ActiveTarget,
    bullseye: boolean,
    playerId: string,
    playerColorInt: number,
    shotX: number,
    shotY: number,
  ): void {
    target.resolved = true;
    if (target.kind !== "penalty") {
      this.shotsHit.set(playerId, (this.shotsHit.get(playerId) ?? 0) + 1);
      if (bullseye) {
        this.bullseyes.set(playerId, (this.bullseyes.get(playerId) ?? 0) + 1);
      }
    }

    const prevStreak = this.streaks.get(playerId) ?? 0;
    const outcome = computeShotScoreDelta(target.kind, bullseye, prevStreak);

    this.streaks.set(playerId, outcome.nextStreak);
    const nextScore = clampScore((this.scores.get(playerId) ?? 0) + outcome.delta);
    this.scores.set(playerId, nextScore);

    this.hitMarkers.push({
      x: shotX,
      y: shotY,
      color: target.kind === "penalty" ? 0xf43f5e : target.kind === "bonus" || bullseye ? 0xfacc15 : 0xffffff,
      size: bullseye || target.kind === "bonus" ? 13 : 10,
      life: 0,
      maxLife: 165,
    });

    const hitTexture =
      target.kind === "bonus"
        ? TARGET_RUSH_ASSETS.sprites.bonusHit.key
        : target.kind === "penalty"
          ? TARGET_RUSH_ASSETS.sprites.penaltyHit.key
          : TARGET_RUSH_ASSETS.sprites.normalHit.key;

    target.sprite.setTexture(hitTexture);
    target.aura?.destroy();
    target.aura = undefined;

    if (target.kind === "bonus") {
      this.playSound(TARGET_RUSH_ASSETS.audio.bonus.key, 0.65);
      this.hitStopRemainingMs = HIT_STOP_MS;
      this.emitBurst(target.x, target.y, 0xfacc15, 22);
      this.rings.push({
        x: target.x,
        y: target.y,
        radius: 16,
        maxRadius: 98,
        color: 0xfacc15,
        lineWidth: 4.2,
        life: 0,
        maxLife: 280,
      });
    } else if (target.kind === "penalty") {
      this.playSound(TARGET_RUSH_ASSETS.audio.penalty.key, 0.65);
      this.hitStopRemainingMs = HIT_STOP_MS;
      this.penaltyFlashMs = 240;
      this.cameras?.main?.shake(140, 0.007);
      this.emitBurst(target.x, target.y, 0xf43f5e, 18);
      this.rings.push({
        x: target.x,
        y: target.y,
        radius: 16,
        maxRadius: 88,
        color: 0xf43f5e,
        lineWidth: 4,
        life: 0,
        maxLife: 260,
      });
    } else {
      this.playSound(TARGET_RUSH_ASSETS.audio.hit.key, 0.55);
      if (bullseye) {
        this.hitStopRemainingMs = HIT_STOP_MS * 0.75;
      }
      this.emitBurst(target.x, target.y, bullseye ? 0xfacc15 : playerColorInt, bullseye ? 18 : 11);
      this.rings.push({
        x: shotX,
        y: shotY,
        radius: 10,
        maxRadius: bullseye ? 80 : 54,
        color: bullseye ? 0xfacc15 : playerColorInt,
        lineWidth: bullseye ? 3.6 : 2.5,
        life: 0,
        maxLife: 220,
      });
    }

    this.spawnFloatingPopup(
      target.x,
      target.y - 26,
      outcome.label,
      target.kind === "penalty" ? "#fb7185" : target.kind === "bonus" || bullseye ? "#fde047" : "#f8fafc",
      bullseye || target.kind === "bonus" ? 22 : 18,
    );

    this.tweens.add({
      targets: target.sprite,
      scale: target.targetScale * 1.22,
      alpha: 0,
      duration: 210,
      ease: "Cubic.easeOut",
      onComplete: () => {
        this.destroyTargetVisuals(target);
      },
    });

    this.tweens.add({
      targets: target.shadow,
      alpha: 0,
      duration: 180,
    });

    this.refreshScoreCards(playerId, target.kind === "penalty");
  }

  private handleShotMiss(playerId: string, x: number, y: number, colorInt: number): void {
    const prevStreak = this.streaks.get(playerId) ?? 0;
    if (prevStreak > 0) {
      this.streaks.set(playerId, 0);
      const card = this.scoreCards.get(playerId);
      if (card) {
        card.streakText.setText("");
        if (prevStreak >= 2) {
          this.spawnFloatingPopup(card.boxX + card.boxW * 0.5, card.boxY - 12, "STREAK LOST", "#fca5a5", 13);
        }
      }
    }
    this.shotMarks.push({ x, y, color: colorInt, life: 0, maxLife: 1400 });
    if (this.shotMarks.length > MAX_SHOT_MARKS) {
      this.shotMarks.shift();
    }
    this.emitBurst(x, y, 0xcbd5e1, 5);
    this.rings.push({
      x,
      y,
      radius: 6,
      maxRadius: 24,
      color: colorInt,
      lineWidth: 1.6,
      life: 0,
      maxLife: 150,
    });
  }

  private updateTargets(deltaMs: number): void {
    const { width: W, height: H } = this.scale;
    const bounds = computeSafeBounds(W, H);
    const dtSec = deltaMs / 1000;

    for (let i = this.activeTargets.length - 1; i >= 0; i--) {
      const t = this.activeTargets[i];
      if (t.resolved) {
        if (!t.sprite.active) {
          this.activeTargets.splice(i, 1);
        }
        continue;
      }

      const ageMs = this.elapsedMs - t.spawnedAt;
      const remainMs = t.lifetimeMs - ageMs;
      if (remainMs <= 0) {
        this.expireTarget(t);
        continue;
      }

      if (t.vx !== 0) {
        t.x += t.vx * dtSec;
        if (t.x < bounds.minX) {
          t.x = bounds.minX;
          t.vx = Math.abs(t.vx);
        } else if (t.x > bounds.maxX) {
          t.x = bounds.maxX;
          t.vx = -Math.abs(t.vx);
        }
      }

      if (t.vy !== 0) {
        t.baseY += t.vy * dtSec;
        if (t.baseY < bounds.minY) {
          t.baseY = bounds.minY;
          t.vy = Math.abs(t.vy);
        } else if (t.baseY > bounds.maxY) {
          t.baseY = bounds.maxY;
          t.vy = -Math.abs(t.vy);
        }
      }

      t.y = t.baseY + Math.sin(this.elapsedMs * 0.005 + t.bobPhase) * t.bobAmp;
      t.sprite.setPosition(t.x, t.y);
      t.shadow.setPosition(t.x, t.y + 128 * t.targetScale * 0.94);

      if (remainMs < EXPIRY_WARN_MS) {
        const warnAlpha = 0.55 + 0.45 * Math.sin(this.elapsedMs * 0.032);
        t.sprite.setAlpha(warnAlpha);
      }

      if (t.aura) {
        const pulse = 1 + 0.08 * Math.sin(this.elapsedMs * 0.01 + t.bobPhase);
        t.aura.setPosition(t.x, t.y).setScale(pulse);
      }

      if (t.kind === "bonus" && Math.random() < 0.24) {
        this.sparks.push({
          x: t.x + (Math.random() - 0.5) * 26,
          y: t.y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 32,
          vy: -18 - Math.random() * 28,
          size: 2.2 + Math.random() * 1.6,
          color: 0xfde047,
          life: 0,
          maxLife: 240,
        });
      }
    }
  }

  private expireTarget(target: ActiveTarget): void {
    target.resolved = true;
    const missTexture =
      target.kind === "bonus"
        ? TARGET_RUSH_ASSETS.sprites.bonusMiss.key
        : target.kind === "penalty"
          ? TARGET_RUSH_ASSETS.sprites.penaltyMiss.key
          : TARGET_RUSH_ASSETS.sprites.normalMiss.key;

    target.sprite.setTexture(missTexture).setAlpha(0.9);
    target.aura?.destroy();
    target.aura = undefined;

    this.tweens.add({
      targets: target.sprite,
      scale: target.targetScale * 0.72,
      alpha: 0,
      duration: 210,
      ease: "Cubic.easeIn",
      onComplete: () => this.destroyTargetVisuals(target),
    });

    this.tweens.add({
      targets: target.shadow,
      alpha: 0,
      duration: 180,
    });
  }

  private destroyTargetVisuals(target: ActiveTarget): void {
    target.sprite.destroy();
    target.shadow.destroy();
    target.aura?.destroy();
  }

  private emitBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 195;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 240 + Math.random() * 180,
      });
    }
    if (this.sparks.length > MAX_SPARKS) {
      this.sparks.splice(0, this.sparks.length - MAX_SPARKS);
    }
  }

  private updateParticlesAndRings(deltaMs: number): void {
    const g = this.fxGraphics;
    if (!g) return;
    g.clear();

    const dtSec = deltaMs / 1000;

    for (let i = this.shotMarks.length - 1; i >= 0; i--) {
      const m = this.shotMarks[i];
      m.life += deltaMs;
      if (m.life >= m.maxLife) {
        this.shotMarks.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, 1 - m.life / m.maxLife) * 0.42;
      g.fillStyle(0x020617, alpha);
      g.fillCircle(m.x, m.y, 3.8);
      g.lineStyle(1.3, m.color, alpha);
      g.strokeCircle(m.x, m.y, 5.2);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += deltaMs;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const progress = r.life / r.maxLife;
      const curRadius = r.radius + (r.maxRadius - r.radius) * progress;
      const alpha = Math.max(0, 1 - progress);
      g.lineStyle(r.lineWidth * (1 - progress * 0.4), r.color, alpha);
      g.strokeCircle(r.x, r.y, curRadius);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += deltaMs;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      s.vy += 260 * dtSec;
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      g.fillStyle(s.color, alpha);
      g.fillCircle(s.x, s.y, s.size * alpha);
    }

    for (let i = this.hitMarkers.length - 1; i >= 0; i--) {
      const hm = this.hitMarkers[i];
      hm.life += deltaMs;
      if (hm.life >= hm.maxLife) {
        this.hitMarkers.splice(i, 1);
        continue;
      }
      const p = hm.life / hm.maxLife;
      const alpha = Math.max(0, 1 - p);
      const inner = 4 + p * 3;
      const outer = hm.size + p * 5;
      const dirs: ReadonlyArray<[number, number]> = [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ];
      g.lineStyle(4, 0x020617, alpha * 0.8);
      for (const [dx, dy] of dirs) {
        g.lineBetween(hm.x + dx * inner, hm.y + dy * inner, hm.x + dx * outer, hm.y + dy * outer);
      }
      g.lineStyle(2.2, hm.color, alpha);
      for (const [dx, dy] of dirs) {
        g.lineBetween(hm.x + dx * inner, hm.y + dy * inner, hm.x + dx * outer, hm.y + dy * outer);
      }
    }
  }

  private spawnFloatingPopup(x: number, y: number, text: string, color: string, fontSize: number): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: `${fontSize}px`,
        fontStyle: "bold",
        color,
        stroke: "#020617",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(58);

    this.tweens.add({
      targets: label,
      y: y - 44,
      alpha: 0,
      duration: 620,
      ease: "Cubic.easeOut",
      onComplete: () => label.destroy(),
    });
  }

  private refreshScoreCards(changedPlayerId: string, wasPenalty: boolean): void {
    let topScore = 0;
    let leaderId: string | null = null;
    let tie = false;

    for (const p of this.players) {
      const s = this.scores.get(p.id) ?? 0;
      if (s > topScore) {
        topScore = s;
        leaderId = p.id;
        tie = false;
      } else if (s === topScore && s > 0) {
        tie = true;
      }
    }

    const soloLeader = !tie ? leaderId : null;
    if (soloLeader && soloLeader !== this.currentLeaderId && this.players.length > 1) {
      const prevLeader = this.currentLeaderId;
      this.currentLeaderId = soloLeader;
      if (prevLeader !== null) {
        const leaderPlayer = this.players.find((p) => p.id === soloLeader);
        if (leaderPlayer) {
          this.showLeadChangeBanner(leaderPlayer);
        }
      }
    } else if (!soloLeader) {
      this.currentLeaderId = null;
    }

    for (const p of this.players) {
      const card = this.scoreCards.get(p.id);
      if (!card) continue;
      const score = this.scores.get(p.id) ?? 0;
      const streak = this.streaks.get(p.id) ?? 0;
      const isLeader = topScore > 0 && score === topScore;

      card.scoreText.setText(String(score));
      card.streakText.setText(streak >= 2 ? `${streak}x streak` : "");
      card.crown.setVisible(isLeader);

      const isChanged = p.id === changedPlayerId;
      this.drawScoreCardBg(
        card.bg,
        card.boxX,
        card.boxY,
        card.boxW,
        card.boxH,
        card.colorInt,
        isLeader,
        card.isActive,
        isChanged && wasPenalty ? 0x4c0519 : undefined,
      );

      if (isChanged) {
        this.tweens.add({
          targets: card.scoreText,
          scale: wasPenalty ? 0.88 : 1.24,
          duration: 110,
          yoyo: true,
          ease: "Quad.easeOut",
        });
        if (wasPenalty) {
          this.time.delayedCall(200, () => {
            if (!this.finished && card.bg.active) {
              this.drawScoreCardBg(
                card.bg,
                card.boxX,
                card.boxY,
                card.boxW,
                card.boxH,
                card.colorInt,
                isLeader,
                card.isActive,
              );
            }
          });
        }
      }
    }
  }

  private showLeadChangeBanner(player: ScenePlayer): void {
    if (!this.leadBanner) return;
    this.leadBanner
      .setText(`${player.name.toUpperCase()} TAKES THE LEAD!`)
      .setColor(player.color || "#fde047")
      .setAlpha(1)
      .setScale(0.92);

    this.tweens.killTweensOf(this.leadBanner);
    this.tweens.add({
      targets: this.leadBanner,
      scale: 1,
      duration: 140,
      ease: "Back.easeOut",
      onComplete: () => {
        if (!this.leadBanner?.active) return;
        this.tweens.add({
          targets: this.leadBanner,
          alpha: 0,
          delay: 1300,
          duration: 320,
        });
      },
    });
  }

  private finishRound(): void {
    if (this.finished) return;
    this.finished = true;
    this.remainingMs = 0;

    if (this.timerText) this.timerText.setText("0.0s");
    this.drawTimerPill(this.scale.width - 98, 40, 148, 46, 0xf43f5e, 0);
    this.spawnTimer?.remove(false);
    this.spawnTimer = undefined;
    this.roundTimer?.remove(false);
    this.roundTimer = undefined;

    const finalScores = buildFinalScores(this.players, this.scores);
    this.endRound(finalScores);
    this.playSound(TARGET_RUSH_ASSETS.audio.roundEnd.key, 0.72);
    this.renderRankedPodium(finalScores);
  }

  private renderRankedPodium(finalScores: SceneScore[]): void {
    const { width: W, height: H } = this.scale;
    const ranked = [...finalScores]
      .map((s) => ({
        ...s,
        player: this.players.find((p) => p.id === s.playerId),
      }))
      .sort((a, b) => b.score - a.score);

    const panelW = Math.min(500, W - 48);
    const panelH = 132 + ranked.length * 38;
    const cx = W * 0.5;
    const cy = H * 0.5;

    const container = this.add.container(cx, cy).setDepth(80);
    this.podiumGroup = container;

    const topScore = ranked[0]?.score ?? 0;
    const winners = ranked.filter((r) => r.score === topScore);
    const leaderColor =
      winners.length === 1 && ranked[0]?.player ? parseHexColor(ranked[0].player.color) : 0x38bdf8;
    const panel = this.add.graphics();
    panel.fillStyle(0x090f1e, 0.94);
    panel.fillRoundedRect(-panelW * 0.5, -panelH * 0.5, panelW, panelH, 20);
    panel.lineStyle(3, leaderColor, 0.95);
    panel.strokeRoundedRect(-panelW * 0.5, -panelH * 0.5, panelW, panelH, 20);
    container.add(panel);

    const title = this.add
      .text(0, -panelH * 0.5 + 34, "TIME'S UP!", {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "32px",
        fontStyle: "bold",
        color: "#ffffff",
      })
      .setOrigin(0.5);
    container.add(title);

    const subtitle = this.add
      .text(0, -panelH * 0.5 + 72, formatPodiumSubtitle(ranked), {
        fontFamily: "system-ui, -apple-system, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: winners.length === 1 && winners[0]?.player?.color ? winners[0].player.color : "#93c5fd",
      })
      .setOrigin(0.5);
    container.add(subtitle);

    ranked.forEach((entry, idx) => {
      const rowY = -panelH * 0.5 + 116 + idx * 38;
      const prefix = idx === 0 && entry.score > 0 ? "★ " : `${idx + 1}. `;
      const nameLabel = this.add
        .text(-panelW * 0.5 + 26, rowY, `${prefix}${entry.player?.name ?? entry.playerId}`, {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "18px",
          fontStyle: idx === 0 ? "bold" : "normal",
          color: entry.player?.color || "#e2e8f0",
        })
        .setOrigin(0, 0.5);

      const hits = this.shotsHit.get(entry.playerId) ?? 0;
      const shots = this.shotsFired.get(entry.playerId) ?? 0;
      const bulls = this.bullseyes.get(entry.playerId) ?? 0;
      const statsLabel = this.add
        .text(panelW * 0.5 - 118, rowY, formatPlayerStats(hits, shots, bulls), {
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "13px",
          color: "#94a3b8",
        })
        .setOrigin(1, 0.5);

      const ptsLabel = this.add
        .text(panelW * 0.5 - 26, rowY, `${entry.score} pts`, {
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#f8fafc",
        })
        .setOrigin(1, 0.5);

      container.add([nameLabel, statsLabel, ptsLabel]);
    });

    container.setScale(0.88).setAlpha(0);
    this.tweens.add({
      targets: container,
      scale: 1,
      alpha: 1,
      duration: 240,
      ease: "Back.easeOut",
    });
  }

  private handleResize(): void {
    const { width: W, height: H } = this.scale;
    this.layoutBackground(W, H);

    const ratio = this.durationMs > 0 ? Math.max(0, Math.min(1, this.remainingMs / this.durationMs)) : 0;
    const pillColor = this.frenzyActive ? 0xf43f5e : ratio <= 0.5 ? 0xf59e0b : 0x38bdf8;
    if (this.timerText) this.timerText.setPosition(W - 98, 37);
    if (this.statusText) this.statusText.setPosition(W - 98, 75);
    if (this.leadBanner) this.leadBanner.setPosition(W - 98, 97);
    this.drawTimerPill(W - 98, 40, 148, 46, pillColor, ratio);

    const players = this.players;
    const count = Math.max(1, players.length);
    const gap = 14;
    const cardW = Math.min(210, Math.max(132, (W - 48 - gap * (count - 1)) / count));
    const cardH = 58;
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (W - totalW) * 0.5;
    const cardY = H - cardH - 16;

    players.forEach((player, idx) => {
      const card = this.scoreCards.get(player.id);
      if (!card) return;
      const boxX = startX + idx * (cardW + gap);
      card.boxX = boxX;
      card.boxY = cardY;
      card.boxW = cardW;
      card.boxH = cardH;
      card.nameText.setPosition(boxX + 14, cardY + 11);
      card.streakText.setPosition(boxX + 14, cardY + 34);
      card.scoreText.setPosition(boxX + cardW - 14, cardY + cardH * 0.52);
      card.crown.setPosition(boxX + cardW - 10, cardY + 6);
      this.drawScoreCardBg(card.bg, boxX, cardY, cardW, cardH, card.colorInt, card.crown.visible, card.isActive);
    });

    if (this.podiumGroup) {
      this.podiumGroup.setPosition(W * 0.5, H * 0.5);
    }
  }

  private playSound(key: string, volume: number): void {
    try {
      if (this.cache?.audio?.exists(key)) {
        this.sound?.play(key, { volume });
      }
    } catch {
      // Ignore autoplay-locked audio errors in browsers before user gesture.
    }
  }

  private handleShutdown(): void {
    this.spawnTimer?.remove(false);
    this.spawnTimer = undefined;
    this.roundTimer?.remove(false);
    this.roundTimer = undefined;

    if (this.resizeHandler) {
      this.scale?.off("resize", this.resizeHandler);
      this.resizeHandler = undefined;
    }

    this.tweens?.killAll();

    for (const target of this.activeTargets) {
      this.destroyTargetVisuals(target);
    }
    this.activeTargets = [];

    for (const reticle of this.reticles.values()) {
      reticle.graphics.destroy();
      reticle.tag.destroy();
    }
    this.reticles.clear();

    for (const card of this.scoreCards.values()) {
      card.bg.destroy();
      card.nameText.destroy();
      card.scoreText.destroy();
      card.streakText.destroy();
      card.crown.destroy();
    }
    this.scoreCards.clear();

    this.podiumGroup?.destroy(true);
    this.podiumGroup = undefined;
    this.sparks = [];
    this.rings = [];
    this.shotMarks = [];
    this.hitMarkers = [];
  }
}
