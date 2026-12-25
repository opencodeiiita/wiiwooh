import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { SceneScore } from "../types";
import { GameScene } from "./GameScene";

const ASSET_BASE = "/assets/target-rush";
const MIN_SCORE = -100_000;
const MAX_SCORE = 100_000;

export type TargetKind = "normal" | "bonus" | "penalty";

export const TARGET_CONFIG: Record<
  TargetKind,
  { points: number; radius: number; displaySize: number; lifetimeMs: number; color: string }
> = {
  normal: { points: 10, radius: 46, displaySize: 108, lifetimeMs: 2_600, color: "#F2F4F8" },
  bonus: { points: 25, radius: 38, displaySize: 88, lifetimeMs: 1_850, color: "#F59E0B" },
  penalty: { points: -15, radius: 44, displaySize: 102, lifetimeMs: 2_400, color: "#EF4444" },
};

type ActiveTarget = {
  id: number;
  kind: TargetKind;
  sprite: Phaser.GameObjects.Image;
  x: number;
  y: number;
  radius: number;
  ageMs: number;
  lifetimeMs: number;
  resolved: boolean;
};

type FireRing = {
  x: number;
  y: number;
  color: number;
  bornAt: number;
  lifeMs: number;
};

type PlayerHud = {
  container: Phaser.GameObjects.Container;
  scoreText: Phaser.GameObjects.Text;
  lastScore: number;
};

/** Clamp an arbitrary numeric score into the integer range allowed by GameResult. */
export function clampScore(score: number): number {
  return Math.max(MIN_SCORE, Math.min(MAX_SCORE, Math.round(score)));
}

/** Convert normalized pointer coords (-1..1) into screen coordinates. */
export function normalizedToScreen(
  nx: number,
  ny: number,
  width: number,
  height: number,
): { x: number; y: number } {
  return {
    x: ((nx + 1) / 2) * width,
    y: ((ny + 1) / 2) * height,
  };
}

/** Return the index of the top-most unhit target within radius of (fx, fy), or -1. */
export function pickHitTargetIndex(
  targets: ReadonlyArray<{ x: number; y: number; radius: number; resolved: boolean }>,
  fx: number,
  fy: number,
): number {
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    if (t.resolved) continue;
    if (Math.hypot(fx - t.x, fy - t.y) <= t.radius) return i;
  }
  return -1;
}

/** Choose a target kind using a roll in [0, 1). */
export function rollTargetKind(roll: number): TargetKind {
  if (roll < 0.6) return "normal";
  if (roll < 0.8) return "bonus";
  return "penalty";
}

/** Format remaining milliseconds into an arcade countdown label. */
export function formatTimer(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  if (clamped < 10_000) return `${(clamped / 1000).toFixed(1)}s`;
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export class TargetRushScene extends GameScene {
  private bgImage?: Phaser.GameObjects.Image;
  private vignette?: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private reticleGraphics!: Phaser.GameObjects.Graphics;
  private reticleLabels = new Map<string, Phaser.GameObjects.Text>();
  private timerText!: Phaser.GameObjects.Text;
  private bannerText?: Phaser.GameObjects.Text;

  private targets: ActiveTarget[] = [];
  private fireRings: FireRing[] = [];
  private scores = new Map<string, number>();
  private hudByPlayer = new Map<string, PlayerHud>();

  private nextTargetId = 1;
  private elapsedMs = 0;
  private spawnCooldownMs = 150;
  private lastWholeSecond = -1;
  private finished = false;
  private audioUnlocked = true;

  private readonly onResize = () => this.layoutUi();

  constructor() {
    super("TargetRush");
  }

  override init() {
    super.init();
    this.targets = [];
    this.fireRings = [];
    this.scores.clear();
    this.hudByPlayer.clear();
    this.reticleLabels.clear();
    this.nextTargetId = 1;
    this.elapsedMs = 0;
    this.spawnCooldownMs = 150;
    this.lastWholeSecond = -1;
    this.finished = false;
    this.bannerText = undefined;
  }

  preload() {
    if (!this.textures.exists("tr-bg")) {
      this.load.image("tr-bg", `${ASSET_BASE}/background.png`);
    }
    const kinds: TargetKind[] = ["normal", "bonus", "penalty"];
    const states = ["", "-hit", "-miss"];
    for (const kind of kinds) {
      for (const state of states) {
        const key = `tr-${kind}${state}`;
        if (!this.textures.exists(key)) {
          this.load.image(key, `${ASSET_BASE}/sprites/target-${kind}${state}.png`);
        }
      }
    }
    if (!this.textures.exists("tr-flash")) {
      this.load.image("tr-flash", `${ASSET_BASE}/sprites/fire-flash.png`);
    }

    const sounds: Array<[string, string]> = [
      ["tr-sfx-fire", `${ASSET_BASE}/audio/fire.ogg`],
      ["tr-sfx-hit", `${ASSET_BASE}/audio/hit.ogg`],
      ["tr-sfx-bonus", `${ASSET_BASE}/audio/bonus.ogg`],
      ["tr-sfx-penalty", `${ASSET_BASE}/audio/penalty.ogg`],
      ["tr-sfx-tick", `${ASSET_BASE}/audio/tick.ogg`],
      ["tr-sfx-end", `${ASSET_BASE}/audio/round-end.ogg`],
    ];
    for (const [key, path] of sounds) {
      if (!this.cache.audio.exists(key)) {
        this.load.audio(key, path);
      }
    }
  }

  create() {
    inputAdapter.drainActions();

    this.bgImage = this.add.image(0, 0, "tr-bg").setDepth(0);
    this.vignette = this.add.graphics().setDepth(1);
    this.fxGraphics = this.add.graphics().setDepth(22);
    this.reticleGraphics = this.add.graphics().setDepth(35);

    this.timerText = this.add
      .text(0, 0, formatTimer(this.durationMs), {
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: "34px",
        fontStyle: "bold",
        color: "#F2F4F8",
        stroke: "#0E111B",
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0)
      .setDepth(40);

    for (const p of this.players) {
      this.scores.set(p.id, 0);
    }

    this.buildPlayerHud();
    this.buildReticleLabels();
    this.layoutUi();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize);

    // Seed initial targets immediately so players have action from frame 1.
    this.spawnTarget("normal");
    this.spawnTarget("normal");
    this.spawnTarget("bonus");

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);
  }

  override update(time: number, delta: number) {
    this.syncPlayersIfNeeded();

    if (!this.finished) {
      this.elapsedMs += delta;
      const remaining = Math.max(0, this.durationMs - this.elapsedMs);
      this.updateTimerHud(remaining);

      if (remaining <= 0) {
        this.finishRound();
      } else {
        this.spawnCooldownMs -= delta;
        const activeCount = this.targets.filter((t) => !t.resolved).length;
        const progress = 1 - remaining / Math.max(1, this.durationMs);
        const maxActive = progress > 0.5 ? 5 : 4;
        if (this.spawnCooldownMs <= 0 && activeCount < maxActive) {
          this.spawnTarget(rollTargetKind(Math.random()));
          this.spawnCooldownMs = Phaser.Math.Linear(780, 480, progress) + Phaser.Math.Between(-90, 90);
        }
        this.handleFires(time);
      }
    }

    this.updateTargets(delta);
    this.renderFireRings(time);
    this.renderReticles();
  }

  private buildPlayerHud() {
    for (const hud of this.hudByPlayer.values()) {
      hud.container.destroy();
    }
    this.hudByPlayer.clear();

    for (const p of this.players) {
      const container = this.add.container(0, 0).setDepth(40);
      const pill = this.add.graphics();
      const colorNum = Phaser.Display.Color.HexStringToColor(p.color).color;
      pill.fillStyle(0x121526, 0.88);
      pill.fillRoundedRect(-64, 0, 128, 42, 12);
      pill.lineStyle(2, colorNum, 0.9);
      pill.strokeRoundedRect(-64, 0, 128, 42, 12);

      const nameText = this.add
        .text(-52, 21, p.name, {
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSize: "14px",
          fontStyle: "bold",
          color: p.color,
        })
        .setOrigin(0, 0.5);

      const scoreText = this.add
        .text(52, 21, String(this.scores.get(p.id) ?? 0), {
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: "18px",
          fontStyle: "bold",
          color: "#F2F4F8",
        })
        .setOrigin(1, 0.5);

      container.add([pill, nameText, scoreText]);
      this.hudByPlayer.set(p.id, { container, scoreText, lastScore: this.scores.get(p.id) ?? 0 });
    }
    this.layoutPlayerHud();
  }

  private buildReticleLabels() {
    for (const lbl of this.reticleLabels.values()) {
      lbl.destroy();
    }
    this.reticleLabels.clear();

    for (const p of this.players) {
      const lbl = this.add
        .text(0, 0, p.name, {
          fontFamily: '"JetBrains Mono", ui-monospace, monospace',
          fontSize: "11px",
          fontStyle: "bold",
          color: p.color,
          stroke: "#0E111B",
          strokeThickness: 4,
        })
        .setOrigin(0, 0.5)
        .setVisible(false)
        .setDepth(36);
      this.reticleLabels.set(p.id, lbl);
    }
  }

  private syncPlayersIfNeeded() {
    let changed = false;
    for (const p of this.players) {
      if (!this.scores.has(p.id)) {
        this.scores.set(p.id, 0);
        changed = true;
      }
    }
    if (changed || this.hudByPlayer.size !== this.players.length) {
      this.buildPlayerHud();
      this.buildReticleLabels();
    }
  }

  private layoutUi() {
    const { width: W, height: H } = this.scale;
    if (this.bgImage) {
      this.bgImage.setPosition(W / 2, H / 2);
      const tex = this.bgImage.texture.getSourceImage() as HTMLImageElement | undefined;
      if (tex && tex.width > 0 && tex.height > 0) {
        const scale = Math.max(W / tex.width, H / tex.height);
        this.bgImage.setScale(scale);
      }
    }
    if (this.vignette) {
      this.vignette.clear();
      this.vignette.fillStyle(0x090b12, 0.18);
      this.vignette.fillRect(0, 0, W, H);
    }
    if (this.timerText) {
      this.timerText.setPosition(W / 2, 18);
    }
    if (this.bannerText) {
      this.bannerText.setPosition(W / 2, H / 2);
    }
    this.layoutPlayerHud();
  }

  private layoutPlayerHud() {
    const { width: W } = this.scale;
    const gap = 12;
    const cardWidth = 128;
    const startX = W - 24 - cardWidth / 2;
    this.players.forEach((p, idx) => {
      const hud = this.hudByPlayer.get(p.id);
      if (!hud) return;
      hud.container.setPosition(startX - idx * (cardWidth + gap), 18);
    });
  }

  private updateTimerHud(remainingMs: number) {
    this.timerText.setText(formatTimer(remainingMs));
    if (remainingMs <= 5_000) {
      this.timerText.setColor("#FB923C");
      const whole = Math.ceil(remainingMs / 1000);
      if (whole !== this.lastWholeSecond && whole > 0 && whole <= 3) {
        this.lastWholeSecond = whole;
        this.playSfx("tr-sfx-tick", 0.35);
        this.tweens.add({
          targets: this.timerText,
          scale: 1.25,
          duration: 120,
          yoyo: true,
        });
      }
    } else {
      this.timerText.setColor("#F2F4F8");
    }
  }

  private spawnTarget(kind: TargetKind) {
    const { width: W, height: H } = this.scale;
    const cfg = TARGET_CONFIG[kind];
    const minX = W * 0.12;
    const maxX = W * 0.88;
    const minY = H * 0.2;
    const maxY = H * 0.84;

    let x = Phaser.Math.FloatBetween(minX, maxX);
    let y = Phaser.Math.FloatBetween(minY, maxY);

    // Try a few times to avoid overlapping existing active targets.
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidateX = Phaser.Math.FloatBetween(minX, maxX);
      const candidateY = Phaser.Math.FloatBetween(minY, maxY);
      const overlaps = this.targets.some(
        (t) => !t.resolved && Math.hypot(t.x - candidateX, t.y - candidateY) < t.radius + cfg.radius + 18,
      );
      if (!overlaps) {
        x = candidateX;
        y = candidateY;
        break;
      }
    }

    const sprite = this.add.image(x, y, `tr-${kind}`).setDepth(10);
    sprite.setDisplaySize(cfg.displaySize, cfg.displaySize);
    const targetScaleX = sprite.scaleX;
    const targetScaleY = sprite.scaleY;
    sprite.setScale(targetScaleX * 0.2, targetScaleY * 0.2);

    this.tweens.add({
      targets: sprite,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      duration: 170,
      ease: "Back.easeOut",
    });

    this.targets.push({
      id: this.nextTargetId++,
      kind,
      sprite,
      x,
      y,
      radius: cfg.radius,
      ageMs: 0,
      lifetimeMs: cfg.lifetimeMs,
      resolved: false,
    });
  }

  private handleFires(time: number) {
    const { width: W, height: H } = this.scale;
    for (const action of inputAdapter.drainActions()) {
      if (action.kind !== "fire") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;

      // Hit test uses the exact (x, y) sent with the fire event.
      const { x: fx, y: fy } = normalizedToScreen(action.x, action.y, W, H);
      const colorNum = Phaser.Display.Color.HexStringToColor(player.color).color;

      this.playSfx("tr-sfx-fire", 0.32);
      this.fireRings.push({ x: fx, y: fy, color: colorNum, bornAt: time, lifeMs: 240 });

      const flash = this.add.image(fx, fy, "tr-flash").setDepth(24).setDisplaySize(86, 86);
      this.tweens.add({
        targets: flash,
        alpha: 0,
        scale: flash.scale * 1.4,
        duration: 180,
        onComplete: () => flash.destroy(),
      });

      const hitIndex = pickHitTargetIndex(this.targets, fx, fy);
      if (hitIndex === -1) continue;

      const target = this.targets[hitIndex];
      target.resolved = true;
      const cfg = TARGET_CONFIG[target.kind];
      target.sprite.setTexture(`tr-${target.kind}-hit`);
      target.sprite.setDisplaySize(cfg.displaySize, cfg.displaySize);

      this.tweens.add({
        targets: target.sprite,
        alpha: 0,
        scaleX: target.sprite.scaleX * 1.35,
        scaleY: target.sprite.scaleY * 1.35,
        duration: 240,
        onComplete: () => target.sprite.destroy(),
      });

      this.addScore(player.id, cfg.points);
      const prefix = cfg.points > 0 ? "+" : "";
      this.spawnPopup(
        target.x,
        target.y - 20,
        `${prefix}${cfg.points}`,
        target.kind === "penalty" ? "#EF4444" : target.kind === "bonus" ? "#FBBF24" : player.color,
      );

      if (target.kind === "bonus") {
        this.playSfx("tr-sfx-bonus", 0.65);
      } else if (target.kind === "penalty") {
        this.playSfx("tr-sfx-penalty", 0.65);
        this.cameras.main.shake(160, 0.01);
      } else {
        this.playSfx("tr-sfx-hit", 0.55);
      }
    }
  }

  private updateTargets(delta: number) {
    for (let i = this.targets.length - 1; i >= 0; i--) {
      const t = this.targets[i];
      if (t.resolved) {
        this.targets.splice(i, 1);
        continue;
      }
      t.ageMs += delta;
      if (t.kind === "bonus") {
        const pulse = 1 + Math.sin(t.ageMs * 0.012) * 0.06;
        const base = TARGET_CONFIG.bonus.displaySize;
        t.sprite.setDisplaySize(base * pulse, base * pulse);
      }
      if (t.ageMs >= t.lifetimeMs) {
        t.resolved = true;
        t.sprite.setTexture(`tr-${t.kind}-miss`);
        t.sprite.setDisplaySize(
          TARGET_CONFIG[t.kind].displaySize,
          TARGET_CONFIG[t.kind].displaySize,
        );
        this.tweens.add({
          targets: t.sprite,
          y: t.y + 24,
          alpha: 0,
          duration: 260,
          onComplete: () => t.sprite.destroy(),
        });
        this.targets.splice(i, 1);
      }
    }
  }

  private spawnPopup(x: number, y: number, label: string, color: string) {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: "26px",
        fontStyle: "bold",
        color,
        stroke: "#0E111B",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(45);

    this.tweens.add({
      targets: txt,
      y: y - 54,
      alpha: 0,
      duration: 620,
      ease: "Cubic.easeOut",
      onComplete: () => txt.destroy(),
    });
  }

  private addScore(playerId: string, delta: number) {
    const next = clampScore((this.scores.get(playerId) ?? 0) + delta);
    this.scores.set(playerId, next);
    const hud = this.hudByPlayer.get(playerId);
    if (!hud) return;
    hud.scoreText.setText(String(next));
    if (next !== hud.lastScore) {
      hud.lastScore = next;
      this.tweens.killTweensOf(hud.container);
      hud.container.setScale(1);
      this.tweens.add({
        targets: hud.container,
        scale: 1.12,
        duration: 90,
        yoyo: true,
      });
    }
  }

  private renderFireRings(time: number) {
    this.fxGraphics.clear();
    for (let i = this.fireRings.length - 1; i >= 0; i--) {
      const r = this.fireRings[i];
      const age = time - r.bornAt;
      if (age >= r.lifeMs) {
        this.fireRings.splice(i, 1);
        continue;
      }
      const t = age / r.lifeMs;
      this.fxGraphics.lineStyle(4 * (1 - t) + 1, r.color, 1 - t);
      this.fxGraphics.strokeCircle(r.x, r.y, 14 + t * 38);
    }
  }

  /** Draw one reticle per player tinted strictly with this.players[i].color. */
  private renderReticles() {
    this.reticleGraphics.clear();
    const { width: W, height: H } = this.scale;

    for (const p of this.players) {
      const ptr = inputAdapter.getPointer(p.id);
      const lbl = this.reticleLabels.get(p.id);
      if (!ptr) {
        lbl?.setVisible(false);
        continue;
      }
      const { x, y } = normalizedToScreen(ptr.x, ptr.y, W, H);
      const color = Phaser.Display.Color.HexStringToColor(p.color).color;
      const alpha = inputAdapter.isStale(p.id) ? 0.3 : 0.96;

      this.reticleGraphics.lineStyle(3, color, alpha);
      this.reticleGraphics.strokeCircle(x, y, 18);
      this.reticleGraphics.lineBetween(x - 28, y, x - 9, y);
      this.reticleGraphics.lineBetween(x + 9, y, x + 28, y);
      this.reticleGraphics.lineBetween(x, y - 28, x, y - 9);
      this.reticleGraphics.lineBetween(x, y + 9, x, y + 28);
      this.reticleGraphics.fillStyle(color, alpha);
      this.reticleGraphics.fillCircle(x, y, 3.5);

      if (lbl) {
        lbl.setPosition(x + 26, y - 20).setAlpha(alpha).setVisible(true);
      }
    }
  }

  private finishRound() {
    if (this.finished) return;
    this.finished = true;
    this.playSfx("tr-sfx-end", 0.65);

    const results: SceneScore[] = this.players.map((p) => ({
      playerId: p.id,
      score: clampScore(this.scores.get(p.id) ?? 0),
    }));

    const best = [...results].sort((a, b) => b.score - a.score)[0];
    const winner = best ? this.players.find((p) => p.id === best.playerId) : undefined;
    const headline = winner ? `TIME'S UP!\n${winner.name} wins (${best.score})` : "TIME'S UP!";

    this.bannerText = this.add
      .text(this.scale.width / 2, this.scale.height / 2, headline, {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSize: "44px",
        fontStyle: "bold",
        color: winner?.color ?? "#F2F4F8",
        align: "center",
        stroke: "#0E111B",
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(50);

    this.endRound(results);
  }

  private playSfx(key: string, volume: number) {
    if (!this.audioUnlocked || !this.cache.audio.exists(key)) return;
    try {
      this.sound.play(key, { volume });
    } catch {
      this.audioUnlocked = false;
    }
  }

  private cleanup() {
    this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize);
    this.tweens.killAll();
    this.time.removeAllEvents();
    for (const t of this.targets) t.sprite.destroy();
    for (const lbl of this.reticleLabels.values()) lbl.destroy();
    this.targets = [];
    this.fireRings = [];
    this.reticleLabels.clear();
  }
}
