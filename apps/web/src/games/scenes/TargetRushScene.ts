import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import { GameScene } from "./GameScene";
import type { ScenePlayer, SceneScore } from "../types";

export type Point2D = { x: number; y: number };
export type TargetKind = "normal" | "bonus" | "penalty";

export type HitCandidate = {
  x: number;
  y: number;
  radius: number;
  depth: number;
  resolved: boolean;
};

type TargetConfig = {
  points: number;
  radius: number;
  spriteScale: number;
  minLifeMs: number;
  maxLifeMs: number;
  minSpeed: number;
  maxSpeed: number;
  ringColor: number | null;
};

const TARGET_CONFIG: Record<TargetKind, TargetConfig> = {
  normal: {
    points: 10,
    radius: 52,
    spriteScale: 0.42,
    minLifeMs: 2600,
    maxLifeMs: 3300,
    minSpeed: 18,
    maxSpeed: 38,
    ringColor: null,
  },
  bonus: {
    points: 25,
    radius: 44,
    spriteScale: 0.36,
    minLifeMs: 1900,
    maxLifeMs: 2400,
    minSpeed: 65,
    maxSpeed: 105,
    ringColor: 0xffd54f,
  },
  penalty: {
    points: -15,
    radius: 44,
    spriteScale: 0.39,
    minLifeMs: 2400,
    maxLifeMs: 3000,
    minSpeed: 14,
    maxSpeed: 28,
    ringColor: 0xff4d4f,
  },
};

const TARGET_KINDS: readonly TargetKind[] = ["normal", "bonus", "penalty"];
const MIN_SCORE = -100_000;
const MAX_SCORE = 100_000;

const ASSET_BASE = "/assets/target-rush";
const FONT_SANS = '"Plus Jakarta Sans", Inter, system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

type ActiveTarget = {
  kind: TargetKind;
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  elapsedMs: number;
  lifeMs: number;
  phaseOffset: number;
  resolved: boolean;
};

type ShotRipple = {
  x: number;
  y: number;
  color: number;
  lifeMs: number;
  maxLifeMs: number;
  maxRadius: number;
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

export function scoreForTargetKind(kind: TargetKind): number {
  return TARGET_CONFIG[kind].points;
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

export function buildFinalScores(
  players: readonly ScenePlayer[],
  scoreMap: ReadonlyMap<string, number>,
): SceneScore[] {
  return players.map((p) => ({
    playerId: p.id,
    score: clampScore(scoreMap.get(p.id) ?? 0),
  }));
}

export class TargetRushScene extends GameScene {
  private bg: Phaser.GameObjects.Image | null = null;
  private vignette: Phaser.GameObjects.Graphics | null = null;
  private targetRingLayer: Phaser.GameObjects.Graphics | null = null;
  private fxLayer: Phaser.GameObjects.Graphics | null = null;
  private cursorLayer: Phaser.GameObjects.Graphics | null = null;

  private timerBg: Phaser.GameObjects.Graphics | null = null;
  private timerText: Phaser.GameObjects.Text | null = null;
  private endBanner: Phaser.GameObjects.Text | null = null;

  private scoreMap = new Map<string, number>();
  private recoilMap = new Map<string, number>();
  private hudEntries: ScoreHudEntry[] = [];
  private cursorTags: CursorTag[] = [];

  private targets: ActiveTarget[] = [];
  private ripples: ShotRipple[] = [];

  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private initialSpawnTimer: Phaser.Time.TimerEvent | null = null;

  private remainingMs = 0;
  private lastTickSecond = -1;
  private waveCount = 0;
  private nextTargetDepth = 10;
  private finished = false;
  private hudSignature = "";

  constructor() {
    super("TargetRush");
  }

  override init(): void {
    super.init();
    this.scoreMap.clear();
    this.recoilMap.clear();
    this.hudEntries = [];
    this.cursorTags = [];
    this.targets = [];
    this.ripples = [];
    this.spawnTimer = null;
    this.initialSpawnTimer = null;
    this.waveCount = 0;
    this.nextTargetDepth = 10;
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

    // Clear stale input events left over before this scene started
    inputAdapter.drainActions();

    this.bg = this.add.image(0, 0, "tr-bg").setDepth(0);
    this.vignette = this.add.graphics().setDepth(1);
    this.targetRingLayer = this.add.graphics().setDepth(8);
    this.fxLayer = this.add.graphics().setDepth(24);
    this.cursorLayer = this.add.graphics().setDepth(32);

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

    this.initialSpawnTimer = this.time.delayedCall(120, () => {
      if (!this.finished) this.spawnWave();
    });

    const intervalMs = Math.max(720, 1020 - Math.max(0, this.players.length - 1) * 80);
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

    this.stepTargets(delta);
    this.redrawTargetRings();
    this.redrawRipples(delta);
    this.redrawReticles(delta);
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

  private getPlayBounds(): { minX: number; maxX: number; minY: number; maxY: number } {
    const { width: w, height: h } = this.scale;
    const s = this.uiScale;
    return {
      minX: w * 0.14,
      maxX: w * 0.86,
      // Keep targets below the top-left /dev/mock badge and top-right timer pill, and above bottom score cards
      minY: Math.max(h * 0.24, 155 * s),
      maxY: Math.max(h * 0.35, h - 105 * s),
    };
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
        .setDepth(33)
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

    if (this.bg && this.textures.exists("tr-bg")) {
      const tex = this.textures.get("tr-bg").getSourceImage() as { width: number; height: number };
      const cover = Math.max(w / Math.max(tex.width, 1), h / Math.max(tex.height, 1));
      this.bg.setPosition(w / 2, h / 2).setScale(cover);
    }

    if (this.vignette) {
      this.vignette.clear();
      this.vignette.fillStyle(0x0b0e17, 0.25);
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
        this.playSfx("tr-sfx-tick", 0.65);
        this.layout();
      }
    }
  }

  private chooseTargetKind(activePenalties: number): TargetKind {
    if (this.waveCount === 1) {
      return Math.random() < 0.3 ? "bonus" : "normal";
    }
    const roll = Math.random();
    if (roll < 0.26) return "bonus";
    if (roll < 0.48 && activePenalties < 2) return "penalty";
    return "normal";
  }

  private pickSpawnPosition(minDist: number): Point2D {
    const bounds = this.getPlayBounds();
    let best: Point2D = {
      x: Phaser.Math.FloatBetween(bounds.minX, bounds.maxX),
      y: Phaser.Math.FloatBetween(bounds.minY, bounds.maxY),
    };
    let bestNearestSq = -1;

    for (let attempt = 0; attempt < 10; attempt++) {
      const cx = Phaser.Math.FloatBetween(bounds.minX, bounds.maxX);
      const cy = Phaser.Math.FloatBetween(bounds.minY, bounds.maxY);

      let nearestSq = Number.POSITIVE_INFINITY;
      for (const t of this.targets) {
        if (t.resolved) continue;
        const dx = cx - t.sprite.x;
        const dy = cy - t.sprite.y;
        nearestSq = Math.min(nearestSq, dx * dx + dy * dy);
      }

      if (nearestSq >= minDist * minDist) {
        return { x: cx, y: cy };
      }
      if (nearestSq > bestNearestSq) {
        bestNearestSq = nearestSq;
        best = { x: cx, y: cy };
      }
    }

    return best;
  }

  private spawnWave(): void {
    const s = this.uiScale;
    this.waveCount += 1;

    const activeCount = this.targets.filter((t) => !t.resolved).length;
    if (activeCount >= 7) return;

    const desired = this.waveCount === 1 ? 2 : Phaser.Math.Between(1, 2);
    const toSpawn = Math.min(desired, 7 - activeCount);

    for (let i = 0; i < toSpawn; i++) {
      const activePenalties = this.targets.filter((t) => !t.resolved && t.kind === "penalty").length;
      const kind = this.chooseTargetKind(activePenalties);
      const cfg = TARGET_CONFIG[kind];
      const pos = this.pickSpawnPosition(115 * s);

      const moveAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(cfg.minSpeed, cfg.maxSpeed) * s;
      const depth = this.nextTargetDepth;
      this.nextTargetDepth = this.nextTargetDepth >= 18 ? 10 : this.nextTargetDepth + 1;

      const targetScale = cfg.spriteScale * s;
      const sprite = this.add
        .image(pos.x, pos.y, `tr-target-${kind}`)
        .setScale(targetScale * 0.15)
        .setDepth(depth);

      this.tweens.add({
        targets: sprite,
        scale: targetScale,
        duration: 160,
        ease: "Back.easeOut",
      });

      this.targets.push({
        kind,
        sprite,
        baseX: pos.x,
        baseY: pos.y,
        vx: Math.cos(moveAngle) * speed,
        vy: Math.sin(moveAngle) * speed * 0.55,
        radius: cfg.radius * s,
        depth,
        elapsedMs: 0,
        lifeMs: Phaser.Math.Between(cfg.minLifeMs, cfg.maxLifeMs),
        phaseOffset: Phaser.Math.FloatBetween(0, Math.PI * 2),
        resolved: false,
      });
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
    this.spawnShotFlash(sx, sy, colorNum);

    const candidates = this.targets.map((t) => ({
      target: t,
      x: t.sprite.x,
      y: t.sprite.y,
      radius: t.radius,
      depth: t.depth,
      resolved: t.resolved,
    }));
    const hit = pickTargetAtPoint(candidates, sx, sy);
    if (!hit) return;

    const target = hit.target;
    target.resolved = true;
    const tx = target.sprite.x;
    const ty = target.sprite.y;

    this.animateTargetHit(target);

    const delta = scoreForTargetKind(target.kind);
    const nextScore = clampScore((this.scoreMap.get(playerId) ?? 0) + delta);
    this.scoreMap.set(playerId, nextScore);
    this.updatePlayerHudScore(playerId, nextScore);

    if (target.kind === "bonus") {
      this.playSfx("tr-sfx-bonus", 0.78);
      this.spawnFloatingText(tx, ty - 22 * s, `+${delta} BONUS!`, "#FFD54F");
    } else if (target.kind === "penalty") {
      this.playSfx("tr-sfx-penalty", 0.75);
      this.cameras.main.shake(150, 0.009);
      this.spawnFloatingText(tx, ty - 22 * s, `${delta} HAZARD!`, "#FF5252");
    } else {
      this.playSfx("tr-sfx-hit", 0.72, Phaser.Math.FloatBetween(0.96, 1.08));
      this.spawnFloatingText(tx, ty - 20 * s, `+${delta}`, player.color);
    }

    this.targets = this.targets.filter((t) => !t.resolved);
  }

  private spawnShotFlash(x: number, y: number, color: number): void {
    const s = this.uiScale;
    this.ripples.push({
      x,
      y,
      color,
      lifeMs: 260,
      maxLifeMs: 260,
      maxRadius: 42 * s,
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
      scale: 0.56 * s,
      alpha: 0,
      duration: 190,
      ease: "Cubic.easeOut",
      onComplete: () => flash.destroy(),
    });
  }

  private animateTargetHit(target: ActiveTarget): void {
    const cfg = TARGET_CONFIG[target.kind];
    const sprite = target.sprite;
    sprite.setTexture(`tr-target-${target.kind}-hit`).setDepth(21);
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scale: cfg.spriteScale * this.uiScale * 1.24,
      alpha: 0,
      duration: 240,
      ease: "Cubic.easeOut",
      onComplete: () => sprite.destroy(),
    });
  }

  private animateTargetMiss(target: ActiveTarget): void {
    const s = this.uiScale;
    const sprite = target.sprite;
    sprite.setTexture(`tr-target-${target.kind}-miss`).setDepth(9);
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      y: sprite.y + 20 * s,
      scale: TARGET_CONFIG[target.kind].spriteScale * s * 0.85,
      alpha: 0,
      duration: 230,
      ease: "Quad.easeIn",
      onComplete: () => sprite.destroy(),
    });
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const s = this.uiScale;
    const txt = this.add
      .text(x, y, label, {
        fontFamily: FONT_MONO,
        fontSize: `${Math.round(23 * s)}px`,
        fontStyle: "bold",
        color,
        stroke: "#0E111B",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(28);
    this.tweens.add({
      targets: txt,
      y: y - 52 * s,
      alpha: 0,
      duration: 720,
      ease: "Cubic.easeIn",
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

  private stepTargets(delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    const s = this.uiScale;
    const bounds = this.getPlayBounds();
    const bobAmp = 6 * s;

    const kept: ActiveTarget[] = [];
    for (const t of this.targets) {
      if (t.resolved) continue;
      t.elapsedMs += delta;

      if (!this.finished && t.elapsedMs >= t.lifeMs) {
        t.resolved = true;
        this.animateTargetMiss(t);
        continue;
      }

      t.baseX += t.vx * dt;
      t.baseY += t.vy * dt;

      if (t.baseX < bounds.minX) {
        t.baseX = bounds.minX;
        t.vx = Math.abs(t.vx);
      } else if (t.baseX > bounds.maxX) {
        t.baseX = bounds.maxX;
        t.vx = -Math.abs(t.vx);
      }

      if (t.baseY < bounds.minY) {
        t.baseY = bounds.minY;
        t.vy = Math.abs(t.vy);
      } else if (t.baseY > bounds.maxY) {
        t.baseY = bounds.maxY;
        t.vy = -Math.abs(t.vy);
      }

      const bobY = Math.sin(t.elapsedMs * 0.005 + t.phaseOffset) * bobAmp;
      t.sprite.setPosition(t.baseX, t.baseY + bobY);
      kept.push(t);
    }
    this.targets = kept;
  }

  private redrawTargetRings(): void {
    if (!this.targetRingLayer) return;
    this.targetRingLayer.clear();

    const pulse = 0.45 + 0.35 * Math.sin(this.time.now * 0.014);
    for (const t of this.targets) {
      if (t.resolved) continue;
      const cfg = TARGET_CONFIG[t.kind];
      const remainingRatio = Math.max(0, 1 - t.elapsedMs / t.lifeMs);

      if (cfg.ringColor !== null) {
        const ringAlpha = t.kind === "penalty" ? pulse : 0.45 + 0.35 * remainingRatio;
        this.targetRingLayer.lineStyle(2.5, cfg.ringColor, ringAlpha);
        this.targetRingLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.06);
      } else if (remainingRatio < 0.28) {
        this.targetRingLayer.lineStyle(2, 0xf2f4f8, remainingRatio * 2);
        this.targetRingLayer.strokeCircle(t.sprite.x, t.sprite.y, t.radius * 1.04);
      }
    }
  }

  private redrawRipples(delta: number): void {
    if (!this.fxLayer) return;
    this.fxLayer.clear();

    const next: ShotRipple[] = [];
    for (const r of this.ripples) {
      r.lifeMs -= delta;
      if (r.lifeMs <= 0) continue;
      const progress = 1 - r.lifeMs / r.maxLifeMs;
      const alpha = r.lifeMs / r.maxLifeMs;
      this.fxLayer.lineStyle(3 * alpha + 1, r.color, 0.85 * alpha);
      this.fxLayer.strokeCircle(r.x, r.y, Math.max(4, r.maxRadius * progress));
      next.push(r);
    }
    this.ripples = next;
  }

  private redrawReticles(delta: number): void {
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

      const recoil = Math.max(0, (this.recoilMap.get(p.id) ?? 0) - delta / 140);
      this.recoilMap.set(p.id, recoil);

      const stale = inputAdapter.isStale(p.id);
      const alpha = stale ? 0.3 : 1;
      const color = Phaser.Display.Color.HexStringToColor(p.color).color;
      const { x, y } = toScreenPoint(ptr.x, ptr.y, w, h);
      const r = (16 + recoil * 6) * s;

      // Dark halo behind reticle keeps any player color readable over bright targets
      this.cursorLayer.lineStyle(4.5, 0x0e111b, 0.75 * alpha);
      this.cursorLayer.strokeCircle(x, y, r);

      this.cursorLayer.lineStyle(2.5, color, alpha);
      this.cursorLayer.strokeCircle(x, y, r);
      this.cursorLayer.fillStyle(color, alpha);
      this.cursorLayer.fillCircle(x, y, 3 * s);

      const innerTick = r * 0.52;
      const outerTick = r * 1.48;
      this.cursorLayer.lineBetween(x - outerTick, y, x - innerTick, y);
      this.cursorLayer.lineBetween(x + innerTick, y, x + outerTick, y);
      this.cursorLayer.lineBetween(x, y - outerTick, x, y - innerTick);
      this.cursorLayer.lineBetween(x, y + innerTick, x, y + outerTick);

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

    this.playSfx("tr-sfx-round-end", 0.75);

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
    for (const entry of this.hudEntries) {
      entry.bg.destroy();
      entry.nameText.destroy();
      entry.scoreText.destroy();
    }
    for (const tag of this.cursorTags) tag.label.destroy();

    this.targets = [];
    this.ripples = [];
    this.hudEntries = [];
    this.cursorTags = [];
    this.scoreMap.clear();
    this.recoilMap.clear();

    this.bg = null;
    this.vignette = null;
    this.targetRingLayer = null;
    this.fxLayer = null;
    this.cursorLayer = null;
    this.timerBg = null;
    this.timerText = null;
    this.endBanner = null;
  }
}
