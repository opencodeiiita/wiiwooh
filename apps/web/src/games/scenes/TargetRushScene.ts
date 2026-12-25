import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import { GameScene } from "./GameScene";
import type { ScenePlayer, SceneScore } from "../types";

export type Point2D = { x: number; y: number };
export type TargetKind = "normal" | "bonus" | "penalty";
export type GalleryLaneId = "upper-rail" | "middle-rail" | "front-lane";

export type HitCandidate = {
  x: number;
  y: number;
  radius: number;
  depth: number;
  resolved: boolean;
};

export type PlayerGalleryStats = {
  score: number;
  quickDraws: number;
  sweeps: number;
  clearedLanes: Set<GalleryLaneId>;
};

type TargetSpec = {
  points: number;
  radius: number;
  spriteScale: number;
  minLifeMs: number;
  maxLifeMs: number;
  minSpeed: number;
  maxSpeed: number;
};

const TARGET_SPECS: Record<TargetKind, TargetSpec> = {
  normal: {
    points: 10,
    radius: 50,
    spriteScale: 0.43,
    minLifeMs: 2500,
    maxLifeMs: 3300,
    minSpeed: 60,
    maxSpeed: 105,
  },
  bonus: {
    points: 25,
    radius: 42,
    spriteScale: 0.37,
    minLifeMs: 1850,
    maxLifeMs: 2400,
    minSpeed: 115,
    maxSpeed: 165,
  },
  penalty: {
    points: -15,
    radius: 44,
    spriteScale: 0.4,
    minLifeMs: 2250,
    maxLifeMs: 2900,
    minSpeed: 48,
    maxSpeed: 84,
  },
};

export const ALL_LANES: readonly GalleryLaneId[] = ["upper-rail", "middle-rail", "front-lane"];
const TARGET_KINDS: readonly TargetKind[] = ["normal", "bonus", "penalty"];
export const QUICK_DRAW_WINDOW_MS = 750;
export const QUICK_DRAW_BONUS = 5;
export const RAIL_SWEEP_BONUS = 20;
const MIN_SCORE = -100_000;
const MAX_SCORE = 100_000;

// Normalized vertical rail heights in the 1920x1080 carnival shooting gallery backdrop
const RAIL_UPPER_RATIO = 0.389;
const RAIL_MIDDLE_RATIO = 0.711;

const ASSET_BASE = "/assets/target-rush";
const FONT_SANS = '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

type GalleryTarget = {
  kind: TargetKind;
  lane: GalleryLaneId;
  sprite: Phaser.GameObjects.Image;
  vx: number;
  baseY: number;
  radius: number;
  depth: number;
  elapsedMs: number;
  lifeMs: number;
  resolved: boolean;
};

type ShotRipple = {
  x: number;
  y: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
  maxRadius: number;
  doubleRing: boolean;
};

type SparkParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  color: number;
  size: number;
  lifeMs: number;
  maxLifeMs: number;
};

type PlayerCardHud = {
  playerId: string;
  bg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  tagText: Phaser.GameObjects.Text;
  scoreText: Phaser.GameObjects.Text;
  color: string;
  colorNum: number;
  lastScore: number;
};

type ReticleLabel = {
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

export function pointInCircle(
  px: number,
  py: number,
  cx: number,
  cy: number,
  radius: number,
): boolean {
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= radius * radius;
}

export function isQuickDrawHit(kind: TargetKind, elapsedMs: number): boolean {
  return kind !== "penalty" && elapsedMs >= 0 && elapsedMs <= QUICK_DRAW_WINDOW_MS;
}

export function scoreForShot(kind: TargetKind, elapsedMs: number): number {
  const base = TARGET_SPECS[kind].points;
  return isQuickDrawHit(kind, elapsedMs) ? base + QUICK_DRAW_BONUS : base;
}

export function recordLaneHit(
  clearedLanes: Set<GalleryLaneId>,
  lane: GalleryLaneId,
  kind: TargetKind,
): boolean {
  if (kind === "penalty") {
    clearedLanes.clear();
    return false;
  }
  clearedLanes.add(lane);
  if (clearedLanes.size >= ALL_LANES.length) {
    clearedLanes.clear();
    return true;
  }
  return false;
}

export function pickTargetAtPoint<T extends HitCandidate>(
  targets: readonly T[],
  px: number,
  py: number,
): T | null {
  let picked: T | null = null;
  for (const t of targets) {
    if (t.resolved) continue;
    if (!pointInCircle(px, py, t.x, t.y, t.radius)) continue;
    if (!picked || t.depth > picked.depth) {
      picked = t;
    }
  }
  return picked;
}

export function formatClock(ms: number): string {
  const secs = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return mins > 0 ? `${mins}:${rem.toString().padStart(2, "0")}` : `${secs}s`;
}

export function buildFinalScores(
  players: readonly ScenePlayer[],
  statsMap: ReadonlyMap<string, Pick<PlayerGalleryStats, "score">>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: clampScore(statsMap.get(p.id)?.score ?? 0),
  }));
}

export function computeWinnerIds(
  players: readonly ScenePlayer[],
  statsMap: ReadonlyMap<string, Pick<PlayerGalleryStats, "score">>,
): Set<string> {
  let best = 0;
  for (const p of players) {
    const s = clampScore(statsMap.get(p.id)?.score ?? 0);
    if (s > best) best = s;
  }
  const winners = new Set<string>();
  if (best <= 0) return winners;
  for (const p of players) {
    if (clampScore(statsMap.get(p.id)?.score ?? 0) === best) {
      winners.add(p.id);
    }
  }
  return winners;
}

function emptyStats(): PlayerGalleryStats {
  return { score: 0, quickDraws: 0, sweeps: 0, clearedLanes: new Set<GalleryLaneId>() };
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export class TargetRushScene extends GameScene {
  private bg: Phaser.GameObjects.Image | null = null;
  private spotlightLayer: Phaser.GameObjects.Graphics | null = null;
  private railMountLayer: Phaser.GameObjects.Graphics | null = null;
  private warningLayer: Phaser.GameObjects.Graphics | null = null;
  private fxLayer: Phaser.GameObjects.Graphics | null = null;
  private cursorLayer: Phaser.GameObjects.Graphics | null = null;
  private hazardFlashLayer: Phaser.GameObjects.Graphics | null = null;

  private timerBg: Phaser.GameObjects.Graphics | null = null;
  private timerText: Phaser.GameObjects.Text | null = null;
  private endBanner: Phaser.GameObjects.Text | null = null;
  private endSubtext: Phaser.GameObjects.Text | null = null;

  private statsMap = new Map<string, PlayerGalleryStats>();
  private smoothPointers = new Map<string, Point2D>();
  private pointerTrails = new Map<string, Point2D[]>();
  private recoilMap = new Map<string, number>();
  private hudCards: PlayerCardHud[] = [];
  private reticleLabels: ReticleLabel[] = [];

  private targets: GalleryTarget[] = [];
  private ripples: ShotRipple[] = [];
  private sparks: SparkParticle[] = [];

  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private initialSpawnTimer: Phaser.Time.TimerEvent | null = null;

  private remainingMs = 0;
  private hazardFlashMs = 0;
  private railScrollPx = 0;
  private lastTickSecond = -1;
  private waveCount = 0;
  private nextDepth = 10;
  private finished = false;
  private hudSignature = "";

  constructor() {
    super("TargetRush");
  }

  override init(): void {
    super.init();
    this.statsMap.clear();
    this.smoothPointers.clear();
    this.pointerTrails.clear();
    this.recoilMap.clear();
    this.hudCards = [];
    this.reticleLabels = [];
    this.targets = [];
    this.ripples = [];
    this.sparks = [];
    this.spawnTimer = null;
    this.initialSpawnTimer = null;
    this.hazardFlashMs = 0;
    this.railScrollPx = 0;
    this.waveCount = 0;
    this.nextDepth = 10;
    this.finished = false;
    this.hudSignature = "";
    this.lastTickSecond = -1;
  }

  preload(): void {
    this.loadImageOnce("tr-bg", `${ASSET_BASE}/background.png`);
    this.loadImageOnce("tr-fire-flash", `${ASSET_BASE}/sprites/fire-flash.png`);

    for (const kind of TARGET_KINDS) {
      this.loadImageOnce(`tr-target-${kind}`, `${ASSET_BASE}/sprites/target-${kind}.png`);
      this.loadImageOnce(`tr-target-${kind}-hit`, `${ASSET_BASE}/sprites/target-${kind}-hit.png`);
      this.loadImageOnce(`tr-target-${kind}-miss`, `${ASSET_BASE}/sprites/target-${kind}-miss.png`);
    }

    this.loadAudioOnce("tr-sfx-fire", `${ASSET_BASE}/audio/fire.ogg`);
    this.loadAudioOnce("tr-sfx-hit", `${ASSET_BASE}/audio/hit.ogg`);
    this.loadAudioOnce("tr-sfx-bonus", `${ASSET_BASE}/audio/bonus.ogg`);
    this.loadAudioOnce("tr-sfx-penalty", `${ASSET_BASE}/audio/penalty.ogg`);
    this.loadAudioOnce("tr-sfx-tick", `${ASSET_BASE}/audio/tick.ogg`);
    this.loadAudioOnce("tr-sfx-round-end", `${ASSET_BASE}/audio/round-end.ogg`);
  }

  create(): void {
    this.remainingMs = this.durationMs;
    this.lastTickSecond = Math.ceil(this.remainingMs / 1000);

    inputAdapter.drainActions();

    this.bg = this.add.image(0, 0, "tr-bg").setDepth(0);
    this.spotlightLayer = this.add.graphics().setDepth(2);
    this.railMountLayer = this.add.graphics().setDepth(7);
    this.warningLayer = this.add.graphics().setDepth(8);
    this.fxLayer = this.add.graphics().setDepth(24);
    this.cursorLayer = this.add.graphics().setDepth(32);
    this.hazardFlashLayer = this.add.graphics().setDepth(38);

    this.timerBg = this.add.graphics().setDepth(40);
    this.timerText = this.add
      .text(0, 0, formatClock(this.remainingMs), {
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

    this.initialSpawnTimer = this.time.delayedCall(90, () => {
      if (!this.finished) this.spawnWave();
    });

    const intervalMs = Math.max(660, 920 - Math.max(0, this.players.length - 1) * 70);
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
        if (action.kind === "fire") {
          this.handleFire(action.playerId, action.x, action.y);
        }
      }

      if (this.remainingMs <= 0) {
        this.finishRound();
      }
    } else {
      inputAdapter.drainActions();
    }

    const dt = Math.min(delta, 50) / 1000;
    const speedBoost = this.remainingMs <= 3500 ? 1.35 : 1;
    this.railScrollPx += 52 * dt * speedBoost;

    this.stepGalleryTargets(delta);
    this.redrawSpotlights();
    this.redrawRailMounts();
    this.redrawTargetHighlights();
    this.redrawFx(delta);
    this.redrawHazardFlash(delta);
    this.redrawReticles(delta, dt);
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
      // Ignore audio errors when playback is restricted
    }
  }

  private get uiScale(): number {
    const { width: w, height: h } = this.scale;
    return Math.max(0.68, Math.min(1.15, Math.min(w / 1280, h / 720)));
  }

  private getCoverMetrics(): { scale: number; top: number; height: number } {
    const { width: w, height: h } = this.scale;
    let texW = 1920;
    let texH = 1080;
    if (this.textures.exists("tr-bg")) {
      const tex = this.textures.get("tr-bg").getSourceImage() as { width: number; height: number };
      texW = Math.max(1, tex.width);
      texH = Math.max(1, tex.height);
    }
    const scale = Math.max(w / texW, h / texH);
    const drawnH = texH * scale;
    return { scale, top: h / 2 - drawnH / 2, height: drawnH };
  }

  private getLaneConfig(lane: GalleryLaneId): {
    y: number;
    railY: number | null;
    minX: number;
    maxX: number;
    dir: 1 | -1;
    depthBase: number;
  } {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const bg = this.getCoverMetrics();
    const standOffset = 46 * s;

    const upperRailY = bg.top + bg.height * RAIL_UPPER_RATIO;
    const middleRailY = bg.top + bg.height * RAIL_MIDDLE_RATIO;

    if (lane === "upper-rail") {
      return {
        y: Math.max(145 * s, upperRailY - standOffset),
        railY: upperRailY,
        minX: Math.min(w * 0.7, Math.max(w * 0.36, 485 * s)),
        maxX: w * 0.89,
        dir: 1,
        depthBase: 10,
      };
    }

    if (lane === "middle-rail") {
      return {
        y: Math.min(h - 165 * s, middleRailY - standOffset),
        railY: middleRailY,
        minX: w * 0.09,
        maxX: w * 0.91,
        dir: -1,
        depthBase: 14,
      };
    }

    return {
      y: Math.max(upperRailY + 54 * s, (upperRailY + middleRailY) * 0.5 - 10 * s),
      railY: null,
      minX: w * 0.13,
      maxX: w * 0.87,
      dir: this.waveCount % 2 === 0 ? 1 : -1,
      depthBase: 17,
    };
  }

  private getOrCreateStats(playerId: string): PlayerGalleryStats {
    let stats = this.statsMap.get(playerId);
    if (!stats) {
      stats = emptyStats();
      this.statsMap.set(playerId, stats);
    }
    return stats;
  }

  private buildHudSignature(): string {
    return this.players.map((p) => `${p.id}:${p.name}:${p.color}`).join("|");
  }

  private syncPlayersHud(): void {
    for (const card of this.hudCards) {
      card.bg.destroy();
      card.nameText.destroy();
      card.tagText.destroy();
      card.scoreText.destroy();
    }
    for (const label of this.reticleLabels) {
      label.label.destroy();
    }
    this.hudCards = [];
    this.reticleLabels = [];

    for (const p of this.players) {
      const stats = this.getOrCreateStats(p.id);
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
      const tagText = this.add
        .text(0, 0, "", {
          fontFamily: FONT_MONO,
          fontSize: "10px",
          fontStyle: "bold",
          color: "#FFD54F",
        })
        .setOrigin(0, 0.5)
        .setDepth(41)
        .setVisible(false);
      const scoreText = this.add
        .text(0, 0, `${stats.score}`, {
          fontFamily: FONT_MONO,
          fontSize: "18px",
          fontStyle: "bold",
          color: "#F2F4F8",
        })
        .setOrigin(1, 0.5)
        .setDepth(41);

      this.hudCards.push({
        playerId: p.id,
        bg,
        nameText,
        tagText,
        scoreText,
        color: p.color,
        colorNum,
        lastScore: stats.score,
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
        .setDepth(33)
        .setVisible(false);
      this.reticleLabels.push({ playerId: p.id, label });
    }
    this.hudSignature = this.buildHudSignature();
  }

  private handleResize(): void {
    this.layout();
  }

  private layout(): void {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const bg = this.getCoverMetrics();

    if (this.bg && this.textures.exists("tr-bg")) {
      this.bg.setPosition(w / 2, h / 2).setScale(bg.scale);
    }

    if (this.timerBg && this.timerText) {
      const pillW = Math.round(112 * s);
      const pillH = Math.round(44 * s);
      const tx = Math.round(w - 22 * s - pillW / 2);
      const ty = Math.round(36 * s);

      this.timerBg.clear();
      this.timerBg.fillStyle(0x0e111b, 0.9);
      this.timerBg.fillRoundedRect(tx - pillW / 2, ty - pillH / 2, pillW, pillH, 12);
      this.timerBg.lineStyle(2, this.remainingMs <= 3500 ? 0xe86a8e : 0x334066, 0.95);
      this.timerBg.strokeRoundedRect(tx - pillW / 2, ty - pillH / 2, pillW, pillH, 12);

      this.timerText.setPosition(tx, ty).setFontSize(`${Math.round(22 * s)}px`);
    }

    this.layoutHudCards();

    if (this.endBanner) {
      this.endBanner.setPosition(w / 2, Math.round(h * 0.45));
    }
    if (this.endSubtext) {
      this.endSubtext.setPosition(w / 2, Math.round(h * 0.53));
    }
  }

  private layoutHudCards(): void {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const count = this.hudCards.length;
    if (count === 0) return;

    const winners = this.finished ? computeWinnerIds(this.players, this.statsMap) : new Set<string>();
    const gap = Math.round(12 * s);
    const maxCardW = Math.floor((w - 24 * s - Math.max(0, count - 1) * gap) / count);
    const cardW = Math.max(88, Math.min(Math.round(166 * s), maxCardW));
    const cardH = Math.round(50 * s);
    const totalW = count * cardW + Math.max(0, count - 1) * gap;
    const startX = (w - totalW) / 2;
    const barY = Math.round(h - 38 * s);

    for (let i = 0; i < count; i++) {
      const card = this.hudCards[i]!;
      const stats = this.getOrCreateStats(card.playerId);
      const isWinner = winners.has(card.playerId);
      const left = startX + i * (cardW + gap);
      const top = barY - cardH / 2;

      card.bg.clear();
      card.bg.fillStyle(0x0e111b, 0.92);
      card.bg.fillRoundedRect(left, top, cardW, cardH, 10);
      card.bg.lineStyle(isWinner ? 3 : 2, isWinner ? 0xffd54f : card.colorNum, 0.95);
      card.bg.strokeRoundedRect(left, top, cardW, cardH, 10);
      card.bg.fillStyle(card.colorNum, 1);
      card.bg.fillRoundedRect(left + 7, top + 8, 4, cardH - 16, 2);

      // Draw 3 mini rail-sweep pip indicators along the bottom-left of the card during play
      if (!this.finished) {
        const pipSize = Math.round(10 * s);
        const pipH = Math.max(3, Math.round(4 * s));
        const pipGap = Math.round(4 * s);
        const pipY = top + cardH - Math.round(11 * s);
        for (let laneIdx = 0; laneIdx < ALL_LANES.length; laneIdx++) {
          const lane = ALL_LANES[laneIdx]!;
          const lit = stats.clearedLanes.has(lane);
          card.bg.fillStyle(lit ? 0xffd54f : 0x242c47, 1);
          card.bg.fillRoundedRect(
            left + 18 + laneIdx * (pipSize + pipGap),
            pipY,
            pipSize,
            pipH,
            1.5,
          );
        }
      }

      const endTag = isWinner
        ? stats.sweeps > 0
          ? `WINNER · ${stats.sweeps} SWEEP`
          : "WINNER"
        : stats.quickDraws > 0
          ? `${stats.quickDraws} QUICK`
          : "";

      card.nameText
        .setPosition(left + 18, barY - Math.round(7 * s))
        .setFontSize(`${Math.round(13 * s)}px`);
      card.tagText
        .setText(this.finished ? endTag : stats.sweeps > 0 ? `${stats.sweeps}x SWEEP` : "")
        .setColor(isWinner ? "#FFD54F" : "#9BA3B8")
        .setPosition(
          left + (this.finished ? 18 : 18 + Math.round(44 * s)),
          barY + Math.round(10 * s),
        )
        .setFontSize(`${Math.round(9.5 * s)}px`)
        .setVisible(this.finished ? Boolean(endTag) : stats.sweeps > 0);
      card.scoreText
        .setPosition(left + cardW - 12, barY)
        .setFontSize(`${Math.round(20 * s)}px`);
    }
  }

  private updateTimerDisplay(): void {
    const sec = Math.max(0, Math.ceil(this.remainingMs / 1000));
    if (this.timerText) {
      this.timerText.setText(formatClock(this.remainingMs));
      this.timerText.setColor(sec <= 3 ? "#E86A8E" : "#F2F4F8");
    }
    if (sec !== this.lastTickSecond) {
      this.lastTickSecond = sec;
      if (sec > 0 && sec <= 3) {
        this.playSfx("tr-sfx-tick", 0.65);
        this.layout();
      }
    }
  }

  private spawnGalleryTarget(
    kind: TargetKind,
    lane: GalleryLaneId,
    chosenX: number,
    dirOverride?: 1 | -1,
  ): void {
    const s = this.uiScale;
    const cfg = this.getLaneConfig(lane);
    const spec = TARGET_SPECS[kind];
    const speedBoost = this.remainingMs <= 3500 ? 1.35 : 1;
    const speed = Phaser.Math.FloatBetween(spec.minSpeed, spec.maxSpeed) * s * speedBoost;
    const depth = cfg.depthBase + (this.nextDepth % 3);
    this.nextDepth += 1;

    const targetScale = spec.spriteScale * s;
    const sprite = this.add
      .image(chosenX, cfg.y, `tr-target-${kind}`)
      .setScale(targetScale, targetScale * 0.08)
      .setDepth(depth);

    this.tweens.add({
      targets: sprite,
      scaleY: targetScale,
      duration: 145,
      ease: "Back.easeOut",
    });

    this.targets.push({
      kind,
      lane,
      sprite,
      vx: (dirOverride ?? cfg.dir) * speed,
      baseY: cfg.y,
      radius: spec.radius * s,
      depth,
      elapsedMs: 0,
      lifeMs: Phaser.Math.Between(spec.minLifeMs, spec.maxLifeMs),
      resolved: false,
    });
  }

  private pickXInLane(lane: GalleryLaneId, minDist: number): number {
    const cfg = this.getLaneConfig(lane);
    let chosenX = Phaser.Math.FloatBetween(cfg.minX, cfg.maxX);
    let bestSpacing = -1;

    for (let attempt = 0; attempt < 12; attempt++) {
      const candidateX = Phaser.Math.FloatBetween(cfg.minX, cfg.maxX);
      let nearest = Number.POSITIVE_INFINITY;
      for (const t of this.targets) {
        if (t.resolved || t.lane !== lane) continue;
        nearest = Math.min(nearest, Math.abs(candidateX - t.sprite.x));
      }
      if (nearest >= minDist) return candidateX;
      if (nearest > bestSpacing) {
        bestSpacing = nearest;
        chosenX = candidateX;
      }
    }
    return chosenX;
  }

  private chooseTargetKind(activePenalties: number): TargetKind {
    if (this.waveCount === 1) {
      return Math.random() < 0.32 ? "bonus" : "normal";
    }
    const roll = Math.random();
    if (roll < 0.25) return "bonus";
    if (roll < 0.43 && activePenalties < 2) return "penalty";
    return "normal";
  }

  private spawnWave(): void {
    const s = this.uiScale;
    this.waveCount += 1;

    const activeCount = this.targets.filter((t) => !t.resolved).length;
    if (activeCount >= 8) return;

    // Every 4th wave spawns a synchronized 3-lane gallery parade
    if (this.waveCount > 1 && this.waveCount % 4 === 0 && activeCount <= 5) {
      for (const lane of ALL_LANES) {
        const activePenalties = this.targets.filter((t) => !t.resolved && t.kind === "penalty").length;
        const kind = lane === "front-lane" ? "bonus" : this.chooseTargetKind(activePenalties);
        const x = this.pickXInLane(lane, 120 * s);
        this.spawnGalleryTarget(kind, lane, x);
      }
      return;
    }

    const desired = this.waveCount === 1 ? 3 : Phaser.Math.Between(2, 3);
    const toSpawn = Math.min(desired, 8 - activeCount);

    for (let i = 0; i < toSpawn; i++) {
      const activePenalties = this.targets.filter((t) => !t.resolved && t.kind === "penalty").length;
      const kind = this.chooseTargetKind(activePenalties);
      const lanePool: GalleryLaneId[] =
        kind === "bonus" ? ["front-lane", "upper-rail"] : ["upper-rail", "middle-rail", "front-lane"];
      const lane = lanePool[(this.waveCount + i) % lanePool.length]!;
      const x = this.pickXInLane(lane, 118 * s);
      this.spawnGalleryTarget(kind, lane, x);
    }
  }

  private handleFire(playerId: string, nx: number, ny: number): void {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return;

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const { x: sx, y: sy } = toScreenPoint(nx, ny, w, h);
    const colorNum = Phaser.Display.Color.HexStringToColor(player.color).color;

    this.recoilMap.set(playerId, 1);
    this.playSfx("tr-sfx-fire", 0.45, Phaser.Math.FloatBetween(0.95, 1.06));
    this.spawnShotFlash(sx, sy, colorNum, false);

    const candidates = this.targets.map((t) => ({
      target: t,
      x: t.sprite.x,
      y: t.sprite.y,
      radius: t.radius,
      depth: t.depth,
      resolved: t.resolved,
    }));
    const hit = pickTargetAtPoint(candidates, sx, sy);

    if (!hit) {
      // Soft spent spark puff on whiff
      this.spawnHitSparks(sx, sy, 0x9ba3b8, 3);
      return;
    }

    const target = hit.target;
    target.resolved = true;
    const tx = target.sprite.x;
    const ty = target.sprite.y;
    const quick = isQuickDrawHit(target.kind, target.elapsedMs);
    const shotDelta = scoreForShot(target.kind, target.elapsedMs);
    const stats = this.getOrCreateStats(playerId);
    const swept = recordLaneHit(stats.clearedLanes, target.lane, target.kind);
    const sweepDelta = swept ? RAIL_SWEEP_BONUS : 0;
    const totalDelta = shotDelta + sweepDelta;

    if (quick) stats.quickDraws += 1;
    if (swept) stats.sweeps += 1;
    stats.score = clampScore(stats.score + totalDelta);

    this.animateTargetKnockdown(target);

    if (target.kind === "penalty") {
      this.playSfx("tr-sfx-penalty", 0.75);
      if (!prefersReducedMotion()) {
        this.cameras.main.shake(150, 0.009);
        this.hazardFlashMs = 220;
      }
      this.spawnShotFlash(tx, ty, 0xff5252, true);
      this.spawnHitSparks(tx, ty, 0xff5252, 8);
      this.spawnFloatingText(tx, ty - 22 * s, `${totalDelta} PENALTY`, "#FF5252");
    } else if (target.kind === "bonus") {
      this.playSfx("tr-sfx-bonus", 0.8);
      this.spawnShotFlash(tx, ty, 0xffd54f, true);
      this.spawnHitSparks(tx, ty, 0xffd54f, 10);
      const label = swept
        ? `3-RAIL SWEEP! +${totalDelta}`
        : quick
          ? `QUICK! +${totalDelta}`
          : `+${totalDelta} BONUS!`;
      this.spawnFloatingText(tx, ty - 26 * s, label, "#FFD54F");
    } else {
      this.playSfx("tr-sfx-hit", 0.72, quick ? 1.12 : Phaser.Math.FloatBetween(0.96, 1.06));
      this.spawnShotFlash(tx, ty, quick || swept ? 0xffd54f : colorNum, swept);
      this.spawnHitSparks(tx, ty, quick || swept ? 0xffd54f : colorNum, swept ? 10 : 7);
      const label = swept
        ? `3-RAIL SWEEP! +${totalDelta}`
        : quick
          ? `QUICK! +${totalDelta}`
          : `+${totalDelta}`;
      this.spawnFloatingText(tx, ty - 24 * s, label, quick || swept ? "#FFD54F" : player.color);
    }

    this.updatePlayerHudScore(playerId, stats.score);
    this.layoutHudCards();
    this.targets = this.targets.filter((t) => !t.resolved);
  }

  private spawnShotFlash(x: number, y: number, color: number, doubleRing: boolean): void {
    const s = this.uiScale;
    this.ripples.push({
      x,
      y,
      color,
      lifeMs: 260,
      maxLifeMs: 260,
      maxRadius: (doubleRing ? 62 : 40) * s,
      doubleRing,
    });

    if (!this.textures.exists("tr-fire-flash")) return;
    const flash = this.add
      .image(x, y, "tr-fire-flash")
      .setRotation(Phaser.Math.FloatBetween(0, Math.PI * 2))
      .setScale(0.28 * s)
      .setTint(color)
      .setDepth(23);
    this.tweens.add({
      targets: flash,
      scale: (doubleRing ? 0.68 : 0.54) * s,
      alpha: 0,
      duration: 190,
      ease: "Cubic.easeOut",
      onComplete: () => flash.destroy(),
    });
  }

  private spawnHitSparks(x: number, y: number, color: number, count: number): void {
    const s = this.uiScale;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(95, 210) * s;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45 * s,
        gravity: 340 * s,
        color,
        size: 3.4 * s,
        lifeMs: 320,
        maxLifeMs: 320,
      });
    }
  }

  private animateTargetKnockdown(target: GalleryTarget): void {
    const spec = TARGET_SPECS[target.kind];
    const sprite = target.sprite;
    sprite.setTexture(`tr-target-${target.kind}-hit`).setDepth(21);
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      y: sprite.y - 14 * this.uiScale,
      scaleX: spec.spriteScale * this.uiScale * 1.18,
      scaleY: spec.spriteScale * this.uiScale * 0.14,
      alpha: 0,
      duration: 210,
      ease: "Cubic.easeOut",
      onComplete: () => sprite.destroy(),
    });
  }

  private animateTargetFlipDown(target: GalleryTarget): void {
    const sprite = target.sprite;
    sprite.setTexture(`tr-target-${target.kind}-miss`).setDepth(9);
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scaleY: 0.04,
      alpha: 0,
      duration: 200,
      ease: "Quad.easeIn",
      onComplete: () => sprite.destroy(),
    });
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const s = this.uiScale;
    const txt = this.add
      .text(x, y, label, {
        fontFamily: FONT_MONO,
        fontSize: `${Math.round(21 * s)}px`,
        fontStyle: "bold",
        color,
        stroke: "#0E111B",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.tweens.add({
      targets: txt,
      y: y - 50 * s,
      alpha: 0,
      delay: 110,
      duration: 660,
      ease: "Cubic.easeOut",
      onComplete: () => txt.destroy(),
    });
  }

  private updatePlayerHudScore(playerId: string, score: number): void {
    const card = this.hudCards.find((c) => c.playerId === playerId);
    if (!card) return;
    card.scoreText.setText(`${score}`);
    if (score !== card.lastScore) {
      card.lastScore = score;
      this.tweens.add({
        targets: card.scoreText,
        scale: 1.24,
        duration: 90,
        yoyo: true,
      });
    }
  }

  private stepGalleryTargets(delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    const kept: GalleryTarget[] = [];

    for (const t of this.targets) {
      if (t.resolved) continue;
      t.elapsedMs += delta;

      if (!this.finished && t.elapsedMs >= t.lifeMs) {
        t.resolved = true;
        this.animateTargetFlipDown(t);
        continue;
      }

      const cfg = this.getLaneConfig(t.lane);
      let nextX = t.sprite.x + t.vx * dt;
      if (nextX < cfg.minX) {
        nextX = cfg.minX;
        t.vx = Math.abs(t.vx);
      } else if (nextX > cfg.maxX) {
        nextX = cfg.maxX;
        t.vx = -Math.abs(t.vx);
      }

      const bob = t.lane === "front-lane" ? Math.sin(t.elapsedMs * 0.005) * 9 * this.uiScale : 0;
      t.sprite.setPosition(nextX, cfg.y + bob);
      kept.push(t);
    }

    this.targets = kept;
  }

  private redrawSpotlights(): void {
    if (!this.spotlightLayer) return;
    this.spotlightLayer.clear();
    const { width: w, height: h } = this.scale;
    const sway = Math.sin(this.time.now * 0.0011) * w * 0.08;

    // Two soft diagonal carnival spotlights from the upper marquee
    this.spotlightLayer.fillStyle(0x9fb4ff, 0.045);
    this.spotlightLayer.beginPath();
    this.spotlightLayer.moveTo(w * 0.34, 0);
    this.spotlightLayer.lineTo(w * 0.44, 0);
    this.spotlightLayer.lineTo(w * 0.52 + sway, h * 0.85);
    this.spotlightLayer.lineTo(w * 0.16 + sway, h * 0.85);
    this.spotlightLayer.closePath();
    this.spotlightLayer.fillPath();

    this.spotlightLayer.fillStyle(0xffe082, 0.038);
    this.spotlightLayer.beginPath();
    this.spotlightLayer.moveTo(w * 0.66, 0);
    this.spotlightLayer.lineTo(w * 0.76, 0);
    this.spotlightLayer.lineTo(w * 0.86 - sway, h * 0.85);
    this.spotlightLayer.lineTo(w * 0.52 - sway, h * 0.85);
    this.spotlightLayer.closePath();
    this.spotlightLayer.fillPath();
  }

  private redrawRailMounts(): void {
    if (!this.railMountLayer) return;
    this.railMountLayer.clear();

    const { width: w } = this.scale;
    const s = this.uiScale;
    const bg = this.getCoverMetrics();
    const upperRailY = bg.top + bg.height * RAIL_UPPER_RATIO;
    const middleRailY = bg.top + bg.height * RAIL_MIDDLE_RATIO;

    // Animated conveyor notches moving along the wooden rails
    const step = 90 * s;
    const offUpper = this.railScrollPx % step;
    const offMid = step - (this.railScrollPx % step);
    this.railMountLayer.fillStyle(0x281b12, 0.5);
    for (let x = offUpper; x < w; x += step) {
      this.railMountLayer.fillRect(x, upperRailY - 3 * s, 10 * s, 5 * s);
    }
    for (let x = offMid; x < w; x += step) {
      this.railMountLayer.fillRect(x, middleRailY - 3 * s, 10 * s, 5 * s);
    }

    // Mechanical wooden slide brackets + ground shadow under each active target
    for (const t of this.targets) {
      if (t.resolved) continue;
      if (t.lane === "front-lane") {
        this.railMountLayer.fillStyle(0x06080f, 0.25);
        this.railMountLayer.fillEllipse(t.sprite.x + 8 * s, t.sprite.y + 12 * s, t.radius * 1.4, t.radius);
      } else {
        const railY = t.lane === "upper-rail" ? upperRailY : middleRailY;
        this.railMountLayer.fillStyle(0x1b110b, 0.82);
        this.railMountLayer.fillRoundedRect(t.sprite.x - 13 * s, railY - 7 * s, 26 * s, 11 * s, 3);
        this.railMountLayer.fillStyle(0xc89a5b, 0.9);
        this.railMountLayer.fillCircle(t.sprite.x, railY - 2 * s, 2.5 * s);
      }
    }
  }

  private redrawTargetHighlights(): void {
    if (!this.warningLayer) return;
    this.warningLayer.clear();

    const pulse = 0.42 + 0.36 * Math.sin(this.time.now * 0.014);
    for (const t of this.targets) {
      if (t.resolved) continue;
      const remaining = Math.max(0, 1 - t.elapsedMs / t.lifeMs);
      if (t.kind === "penalty") {
        this.warningLayer.lineStyle(2.5, 0xff4d4f, pulse);
        this.warningLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.06);
      } else if (t.kind === "bonus") {
        this.warningLayer.lineStyle(2.2, 0xffd54f, 0.55 + 0.25 * pulse);
        this.warningLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.08);
      } else if (remaining < 0.28) {
        this.warningLayer.lineStyle(2, 0xf2f4f8, remaining * 2.1);
        this.warningLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.04);
      }
    }
  }

  private redrawFx(delta: number): void {
    if (!this.fxLayer) return;
    this.fxLayer.clear();

    const dt = Math.min(delta, 50) / 1000;

    const nextRipples: ShotRipple[] = [];
    for (const r of this.ripples) {
      r.lifeMs -= delta;
      if (r.lifeMs <= 0) continue;
      const progress = 1 - r.lifeMs / r.maxLifeMs;
      const alpha = r.lifeMs / r.maxLifeMs;
      this.fxLayer.lineStyle(3 * alpha + 1, r.color, 0.85 * alpha);
      this.fxLayer.strokeCircle(r.x, r.y, Math.max(4, r.maxRadius * progress));
      if (r.doubleRing) {
        this.fxLayer.lineStyle(2, 0xffffff, 0.65 * alpha);
        this.fxLayer.strokeCircle(r.x, r.y, Math.max(2, r.maxRadius * progress * 0.6));
      }
      nextRipples.push(r);
    }
    this.ripples = nextRipples;

    const nextSparks: SparkParticle[] = [];
    for (const sp of this.sparks) {
      sp.lifeMs -= delta;
      if (sp.lifeMs <= 0) continue;
      sp.vy += sp.gravity * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const alpha = sp.lifeMs / sp.maxLifeMs;
      this.fxLayer.fillStyle(sp.color, alpha);
      this.fxLayer.fillCircle(sp.x, sp.y, sp.size * alpha);
      nextSparks.push(sp);
    }
    this.sparks = nextSparks;
  }

  private redrawHazardFlash(delta: number): void {
    if (!this.hazardFlashLayer) return;
    this.hazardFlashLayer.clear();
    if (this.hazardFlashMs <= 0) return;

    this.hazardFlashMs = Math.max(0, this.hazardFlashMs - delta);
    const alpha = (this.hazardFlashMs / 220) * 0.24;
    const { width: w, height: h } = this.scale;
    this.hazardFlashLayer.fillStyle(0xff3b3b, alpha);
    this.hazardFlashLayer.fillRect(0, 0, w, h);
  }

  private redrawReticles(delta: number, dt: number): void {
    if (!this.cursorLayer) return;
    this.cursorLayer.clear();

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const smooth = 1 - Math.exp(-26 * dt);

    for (const item of this.reticleLabels) {
      const p = this.players.find((pl) => pl.id === item.playerId);
      const ptr = p ? inputAdapter.getPointer(p.id) : undefined;
      if (!p || !ptr) {
        item.label.setVisible(false);
        this.smoothPointers.delete(item.playerId);
        this.pointerTrails.delete(item.playerId);
        continue;
      }

      const targetPt = toScreenPoint(ptr.x, ptr.y, w, h);
      const prev = this.smoothPointers.get(p.id);
      const x = prev ? prev.x + (targetPt.x - prev.x) * smooth : targetPt.x;
      const y = prev ? prev.y + (targetPt.y - prev.y) * smooth : targetPt.y;
      this.smoothPointers.set(p.id, { x, y });

      const trail = this.pointerTrails.get(p.id) ?? [];
      trail.push({ x, y });
      if (trail.length > 4) trail.shift();
      this.pointerTrails.set(p.id, trail);

      const recoil = Math.max(0, (this.recoilMap.get(p.id) ?? 0) - delta / 140);
      this.recoilMap.set(p.id, recoil);

      const stale = inputAdapter.isStale(p.id);
      const alpha = stale ? 0.28 : 1;
      const color = Phaser.Display.Color.HexStringToColor(p.color).color;
      const r = (15 + recoil * 6) * s;

      if (!stale && trail.length > 1) {
        for (let idx = 0; idx < trail.length - 1; idx++) {
          const pt = trail[idx]!;
          const tAlpha = ((idx + 1) / trail.length) * 0.28;
          this.cursorLayer.fillStyle(color, tAlpha);
          this.cursorLayer.fillCircle(pt.x, pt.y, (2 + idx * 0.6) * s);
        }
      }

      this.cursorLayer.lineStyle(4.5, 0x0e111b, 0.78 * alpha);
      this.cursorLayer.strokeCircle(x, y, r);

      this.cursorLayer.lineStyle(2.5, color, alpha);
      this.cursorLayer.strokeCircle(x, y, r);
      this.cursorLayer.fillStyle(color, alpha);
      this.cursorLayer.fillCircle(x, y, 3 * s);

      const inner = r * 0.5;
      const outer = r * 1.45;
      this.cursorLayer.lineBetween(x - outer, y, x - inner, y);
      this.cursorLayer.lineBetween(x + inner, y, x + outer, y);
      this.cursorLayer.lineBetween(x, y - outer, x, y - inner);
      this.cursorLayer.lineBetween(x, y + inner, x, y + outer);

      item.label.setPosition(x, y - r - 6 * s).setAlpha(alpha).setVisible(true);
    }
  }

  private finishRound(): void {
    if (this.finished) return;
    this.finished = true;

    this.spawnTimer?.remove(false);
    this.spawnTimer = null;
    this.initialSpawnTimer?.remove(false);
    this.initialSpawnTimer = null;

    this.playSfx("tr-sfx-round-end", 0.78);

    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    const winners = computeWinnerIds(this.players, this.statsMap);
    const winnerNames = this.players
      .filter((p) => winners.has(p.id))
      .map((p) => p.name)
      .join(" & ");

    this.endBanner = this.add
      .text(w / 2, Math.round(h * 0.45), "ROUND OVER!", {
        fontFamily: FONT_MONO,
        fontSize: `${Math.round(44 * s)}px`,
        fontStyle: "bold",
        color: "#FFD54F",
        stroke: "#0E111B",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(50);

    if (winnerNames) {
      this.endSubtext = this.add
        .text(w / 2, Math.round(h * 0.53), `${winnerNames} WINS THE GALLERY!`, {
          fontFamily: FONT_MONO,
          fontSize: `${Math.round(18 * s)}px`,
          fontStyle: "bold",
          color: "#F2F4F8",
          stroke: "#0E111B",
          strokeThickness: 5,
        })
        .setOrigin(0.5)
        .setDepth(50);
    }

    this.layoutHudCards();
    const finalScores = buildFinalScores(this.players, this.statsMap);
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
    for (const card of this.hudCards) {
      card.bg.destroy();
      card.nameText.destroy();
      card.tagText.destroy();
      card.scoreText.destroy();
    }
    for (const item of this.reticleLabels) item.label.destroy();

    this.targets = [];
    this.ripples = [];
    this.sparks = [];
    this.hudCards = [];
    this.reticleLabels = [];
    this.statsMap.clear();
    this.smoothPointers.clear();
    this.pointerTrails.clear();
    this.recoilMap.clear();

    this.bg = null;
    this.spotlightLayer = null;
    this.railMountLayer = null;
    this.warningLayer = null;
    this.fxLayer = null;
    this.cursorLayer = null;
    this.hazardFlashLayer = null;
    this.timerBg = null;
    this.timerText = null;
    this.endBanner = null;
    this.endSubtext = null;
  }
}
