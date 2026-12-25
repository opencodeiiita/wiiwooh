import Phaser from "phaser";
import { inputAdapter } from "../systems/InputAdapter";
import type { SceneScore } from "../types";
import { GameScene } from "./GameScene";

const ASSET_BASE = "/assets/fruit-slash";
const FRUIT_COUNT = 5;
const FRUIT_SCORE = 10;
const COMBO_BONUS = 5;
const BOMB_PENALTY = 25;
const MIN_SCORE = -100_000;
const MAX_SCORE = 100_000;

type EntityKind = "fruit" | "bomb";

type TargetEntity = {
  id: number;
  kind: EntityKind;
  fruitId: number;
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
  alpha: number;
};

type SlashTrail = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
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

/** Shortest Euclidean distance from circle center (cx, cy) to segment (x1,y1)-(x2,y2). */
export function segmentCircleDistance(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(cx - x1, cy - y1);
  const t = Math.max(0, Math.min(1, ((cx - x1) * dx + (cy - y1) * dy) / lenSq));
  return Math.hypot(cx - (x1 + t * dx), cy - (y1 + t * dy));
}

/** Build a screen-space slash segment centered on (px, py) along screen-space angle. */
export function swingSegment(
  px: number,
  py: number,
  angle: number,
  strength: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const clampedStrength = Math.max(0, Math.min(1, strength));
  const halfLen = 65 + clampedStrength * 75;
  const dx = Math.cos(angle) * halfLen;
  const dy = Math.sin(angle) * halfLen;
  return { x1: px - dx, y1: py - dy, x2: px + dx, y2: py + dy };
}

/** Compute score delta for a single swing based on sliced fruit and bomb counts. */
export function computeFruitSlashScore(fruitHits: number, bombHits: number): number {
  const fruitPoints = fruitHits > 0 ? fruitHits * FRUIT_SCORE + Math.max(0, fruitHits - 1) * COMBO_BONUS : 0;
  return fruitPoints - bombHits * BOMB_PENALTY;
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

export class FruitSlashScene extends GameScene {
  private bgImage?: Phaser.GameObjects.Image;
  private vignette?: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private cursorGraphics!: Phaser.GameObjects.Graphics;
  private timerText!: Phaser.GameObjects.Text;
  private bannerText?: Phaser.GameObjects.Text;

  private entities: TargetEntity[] = [];
  private halves: SlicedHalf[] = [];
  private trails: SlashTrail[] = [];
  private scores = new Map<string, number>();
  private hudByPlayer = new Map<string, PlayerHud>();

  private nextEntityId = 1;
  private elapsedMs = 0;
  private spawnCooldownMs = 250;
  private lastWholeSecond = -1;
  private finished = false;
  private audioUnlocked = true;

  private readonly onResize = () => this.layoutUi();

  constructor() {
    super("FruitSlash");
  }

  override init() {
    super.init();
    this.entities = [];
    this.halves = [];
    this.trails = [];
    this.scores.clear();
    this.hudByPlayer.clear();
    this.nextEntityId = 1;
    this.elapsedMs = 0;
    this.spawnCooldownMs = 250;
    this.lastWholeSecond = -1;
    this.finished = false;
    this.bannerText = undefined;
  }

  preload() {
    if (!this.textures.exists("fs-bg")) {
      this.load.image("fs-bg", `${ASSET_BASE}/background.png`);
    }
    for (let i = 1; i <= FRUIT_COUNT; i++) {
      if (!this.textures.exists(`fs-fruit-${i}`)) {
        this.load.image(`fs-fruit-${i}`, `${ASSET_BASE}/sprites/fruit-${i}.png`);
      }
      if (!this.textures.exists(`fs-fruit-${i}-left`)) {
        this.load.image(`fs-fruit-${i}-left`, `${ASSET_BASE}/sprites/fruit-${i}-left.png`);
      }
      if (!this.textures.exists(`fs-fruit-${i}-right`)) {
        this.load.image(`fs-fruit-${i}-right`, `${ASSET_BASE}/sprites/fruit-${i}-right.png`);
      }
    }
    if (!this.textures.exists("fs-bomb")) {
      this.load.image("fs-bomb", `${ASSET_BASE}/sprites/bomb.png`);
    }
    if (!this.textures.exists("fs-explosion")) {
      this.load.image("fs-explosion", `${ASSET_BASE}/sprites/explosion.png`);
    }
    if (!this.textures.exists("fs-spark")) {
      this.load.image("fs-spark", `${ASSET_BASE}/sprites/slash-trail.png`);
    }

    const sounds: Array<[string, string]> = [
      ["fs-sfx-slice", `${ASSET_BASE}/audio/slice.ogg`],
      ["fs-sfx-bomb", `${ASSET_BASE}/audio/bomb.ogg`],
      ["fs-sfx-miss", `${ASSET_BASE}/audio/miss.ogg`],
      ["fs-sfx-tick", `${ASSET_BASE}/audio/tick.ogg`],
      ["fs-sfx-end", `${ASSET_BASE}/audio/round-end.ogg`],
    ];
    for (const [key, path] of sounds) {
      if (!this.cache.audio.exists(key)) {
        this.load.audio(key, path);
      }
    }
  }

  create() {
    inputAdapter.drainActions();

    this.bgImage = this.add.image(0, 0, "fs-bg").setDepth(0);
    this.vignette = this.add.graphics().setDepth(1);
    this.fxGraphics = this.add.graphics().setDepth(20);
    this.cursorGraphics = this.add.graphics().setDepth(30);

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
    this.layoutUi();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize);

    // Kick off immediately with a welcoming pair of fruits.
    this.spawnEntity("fruit");
    if (this.scale.width > 500) this.spawnEntity("fruit");

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);
  }

  override update(time: number, delta: number) {
    const dtSec = Math.min(delta, 50) / 1000;
    this.syncPlayerHudIfNeeded();

    if (!this.finished) {
      this.elapsedMs += delta;
      const remaining = Math.max(0, this.durationMs - this.elapsedMs);
      this.updateTimerHud(remaining);

      if (remaining <= 0) {
        this.finishRound();
      } else {
        this.spawnCooldownMs -= delta;
        if (this.spawnCooldownMs <= 0) {
          this.spawnWave(remaining);
        }
        this.handleSwings(time);
      }
    }

    this.updateEntities(dtSec);
    this.updateHalves(dtSec);
    this.renderTrails(time);
    this.renderCursors();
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

  private syncPlayerHudIfNeeded() {
    let changed = false;
    for (const p of this.players) {
      if (!this.scores.has(p.id)) {
        this.scores.set(p.id, 0);
        changed = true;
      }
    }
    if (changed || this.hudByPlayer.size !== this.players.length) {
      this.buildPlayerHud();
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
      this.vignette.fillStyle(0x090b12, 0.28);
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
      const col = idx;
      const y = 18;
      const x = startX - col * (cardWidth + gap);
      hud.container.setPosition(x, y);
    });
  }

  private updateTimerHud(remainingMs: number) {
    this.timerText.setText(formatTimer(remainingMs));
    if (remainingMs <= 5_000) {
      this.timerText.setColor("#FB923C");
      const whole = Math.ceil(remainingMs / 1000);
      if (whole !== this.lastWholeSecond && whole > 0 && whole <= 3) {
        this.lastWholeSecond = whole;
        this.playSfx("fs-sfx-tick", 0.35);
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

  private spawnWave(remainingMs: number) {
    const progress = 1 - remainingMs / Math.max(1, this.durationMs);
    const count = Phaser.Math.Between(1, progress > 0.55 ? 3 : 2);
    for (let i = 0; i < count; i++) {
      // Slightly higher bomb chance later in the round, never on the very first fruit.
      const bombChance = this.elapsedMs < 1500 ? 0.08 : 0.18 + progress * 0.08;
      const kind: EntityKind = Math.random() < bombChance ? "bomb" : "fruit";
      this.spawnEntity(kind);
    }
    const baseDelay = Phaser.Math.Linear(960, 620, progress);
    this.spawnCooldownMs = baseDelay + Phaser.Math.Between(-110, 110);
  }

  private spawnEntity(kind: EntityKind) {
    const { width: W, height: H } = this.scale;
    const x = Phaser.Math.FloatBetween(W * 0.14, W * 0.86);
    const y = H + 75;

    const gravity = H * 1.15;
    const peakHeight = Phaser.Math.FloatBetween(H * 0.58, H * 0.84);
    const vy = -Math.sqrt(2 * gravity * peakHeight);
    const toCenter = (W / 2 - x) / Math.max(1, W);
    const vx = toCenter * Phaser.Math.FloatBetween(120, 260) + Phaser.Math.FloatBetween(-70, 70);

    const fruitId = Phaser.Math.Between(1, FRUIT_COUNT);
    const texKey = kind === "bomb" ? "fs-bomb" : `fs-fruit-${fruitId}`;
    const sprite = this.add.image(x, y, texKey).setDepth(10);
    const displaySize = kind === "bomb" ? 96 : 104;
    sprite.setDisplaySize(displaySize, displaySize);

    this.entities.push({
      id: this.nextEntityId++,
      kind,
      fruitId,
      sprite,
      vx,
      vy,
      spin: Phaser.Math.FloatBetween(-2.8, 2.8),
      radius: displaySize * 0.44,
      sliced: false,
    });
  }

  private handleSwings(time: number) {
    const { width: W, height: H } = this.scale;
    for (const action of inputAdapter.drainActions()) {
      if (action.kind !== "swing") continue;
      const player = this.players.find((p) => p.id === action.playerId);
      if (!player) continue;

      const ptr = inputAdapter.getPointer(action.playerId) ?? { x: 0, y: 0 };
      const px = ((ptr.x + 1) / 2) * W;
      const py = ((ptr.y + 1) / 2) * H;
      const seg = swingSegment(px, py, action.angle, action.strength);
      const colorNum = Phaser.Display.Color.HexStringToColor(player.color).color;

      this.trails.push({
        x1: seg.x1,
        y1: seg.y1,
        x2: seg.x2,
        y2: seg.y2,
        color: colorNum,
        bornAt: time,
        lifeMs: 260,
      });

      let fruitHits = 0;
      let bombHits = 0;

      for (const entity of this.entities) {
        if (entity.sliced) continue;
        const dist = segmentCircleDistance(
          seg.x1,
          seg.y1,
          seg.x2,
          seg.y2,
          entity.sprite.x,
          entity.sprite.y,
        );
        if (dist <= entity.radius) {
          entity.sliced = true;
          if (entity.kind === "fruit") {
            fruitHits++;
            this.spawnFruitSliceFx(entity, action.angle);
          } else {
            bombHits++;
            this.spawnBombFx(entity.sprite.x, entity.sprite.y);
          }
          entity.sprite.destroy();
        }
      }

      if (fruitHits > 0 || bombHits > 0) {
        const delta = computeFruitSlashScore(fruitHits, bombHits);
        this.addScore(player.id, delta);

        if (fruitHits > 0) {
          this.playSfx("fs-sfx-slice", 0.6);
          const label = fruitHits > 1 ? `+${fruitHits * FRUIT_SCORE + (fruitHits - 1) * COMBO_BONUS}  x${fruitHits}!` : `+${FRUIT_SCORE}`;
          this.spawnPopup(px, py - 24, label, player.color);
        }
        if (bombHits > 0) {
          this.playSfx("fs-sfx-bomb", 0.65);
          this.cameras.main.shake(180, 0.012);
          this.spawnPopup(px, py + 12, `-${bombHits * BOMB_PENALTY}`, "#EF4444");
        }
      }
    }
  }

  private spawnFruitSliceFx(entity: TargetEntity, angle: number) {
    const x = entity.sprite.x;
    const y = entity.sprite.y;
    const size = entity.sprite.displayWidth;
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);
    const impulse = 135;

    const left = this.add.image(x, y, `fs-fruit-${entity.fruitId}-left`).setDepth(12);
    const right = this.add.image(x, y, `fs-fruit-${entity.fruitId}-right`).setDepth(12);
    left.setDisplaySize(size, size).setRotation(entity.sprite.rotation);
    right.setDisplaySize(size, size).setRotation(entity.sprite.rotation);

    this.halves.push(
      {
        sprite: left,
        vx: entity.vx - Math.abs(perpX) * impulse - 35,
        vy: entity.vy * 0.55 - 120,
        spin: -4.2,
        alpha: 1,
      },
      {
        sprite: right,
        vx: entity.vx + Math.abs(perpX) * impulse + 35,
        vy: entity.vy * 0.55 - 120 + perpY * 10,
        spin: 4.2,
        alpha: 1,
      },
    );

    const spark = this.add.image(x, y, "fs-spark").setDepth(18).setDisplaySize(120, 120);
    spark.setRotation(angle);
    this.tweens.add({
      targets: spark,
      alpha: 0,
      scale: spark.scale * 1.45,
      duration: 240,
      onComplete: () => spark.destroy(),
    });
  }

  private spawnBombFx(x: number, y: number) {
    const boom = this.add.image(x, y, "fs-explosion").setDepth(25).setDisplaySize(150, 150);
    this.tweens.add({
      targets: boom,
      alpha: 0,
      scale: boom.scale * 1.6,
      duration: 380,
      onComplete: () => boom.destroy(),
    });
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
      y: y - 56,
      alpha: 0,
      duration: 650,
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

  private updateEntities(dtSec: number) {
    const H = this.scale.height;
    const gravity = H * 1.15;

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.sliced) {
        this.entities.splice(i, 1);
        continue;
      }
      e.vy += gravity * dtSec;
      e.sprite.x += e.vx * dtSec;
      e.sprite.y += e.vy * dtSec;
      e.sprite.rotation += e.spin * dtSec;

      if (e.sprite.y > H + 120 && e.vy > 0) {
        if (e.kind === "fruit" && !this.finished) {
          this.playSfx("fs-sfx-miss", 0.2);
        }
        e.sprite.destroy();
        this.entities.splice(i, 1);
      }
    }
  }

  private updateHalves(dtSec: number) {
    const gravity = this.scale.height * 1.35;
    for (let i = this.halves.length - 1; i >= 0; i--) {
      const h = this.halves[i];
      h.vy += gravity * dtSec;
      h.sprite.x += h.vx * dtSec;
      h.sprite.y += h.vy * dtSec;
      h.sprite.rotation += h.spin * dtSec;
      h.alpha -= dtSec * 1.25;
      h.sprite.setAlpha(Math.max(0, h.alpha));

      if (h.alpha <= 0 || h.sprite.y > this.scale.height + 160) {
        h.sprite.destroy();
        this.halves.splice(i, 1);
      }
    }
  }

  private renderTrails(time: number) {
    this.fxGraphics.clear();
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const tr = this.trails[i];
      const age = time - tr.bornAt;
      if (age >= tr.lifeMs) {
        this.trails.splice(i, 1);
        continue;
      }
      const alpha = 1 - age / tr.lifeMs;
      this.fxGraphics.lineStyle(12 * alpha + 2, tr.color, alpha * 0.55);
      this.fxGraphics.lineBetween(tr.x1, tr.y1, tr.x2, tr.y2);
      this.fxGraphics.lineStyle(4 * alpha + 1, 0xffffff, alpha * 0.9);
      this.fxGraphics.lineBetween(tr.x1, tr.y1, tr.x2, tr.y2);
    }
  }

  private renderCursors() {
    this.cursorGraphics.clear();
    const { width: W, height: H } = this.scale;
    for (const p of this.players) {
      const ptr = inputAdapter.getPointer(p.id);
      if (!ptr) continue;
      const x = ((ptr.x + 1) / 2) * W;
      const y = ((ptr.y + 1) / 2) * H;
      const color = Phaser.Display.Color.HexStringToColor(p.color).color;
      const alpha = inputAdapter.isStale(p.id) ? 0.28 : 0.92;

      this.cursorGraphics.lineStyle(3, color, alpha);
      this.cursorGraphics.strokeCircle(x, y, 16);
      this.cursorGraphics.fillStyle(0xffffff, alpha);
      this.cursorGraphics.fillCircle(x, y, 3.5);
    }
  }

  private finishRound() {
    if (this.finished) return;
    this.finished = true;
    this.playSfx("fs-sfx-end", 0.65);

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
    for (const e of this.entities) e.sprite.destroy();
    for (const h of this.halves) h.sprite.destroy();
    this.entities = [];
    this.halves = [];
    this.trails = [];
  }
}
