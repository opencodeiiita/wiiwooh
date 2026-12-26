import Phaser from "phaser";
import { GameScene } from "./GameScene";
import { inputAdapter } from "../systems/InputAdapter";

type TargetKind = "normal" | "bonus" | "penalty";

type Target = {
  kind: TargetKind;
  x: number;
  y: number;
  expiresAt: number;
  sprite: Phaser.GameObjects.Image;
};

type PlayerState = {
  score: number;
  reticle: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
};

const POINTS: Record<TargetKind, number> = {
  normal: 10,
  bonus: 25,
  penalty: -15,
};

const LIFETIME: Record<TargetKind, number> = {
  normal: 2500,
  bonus: 1600,
  penalty: 2200,
};

const ASSETS = "/assets/target-rush";

export class TargetRushScene extends GameScene {
  private targets: Target[] = [];
  private states = new Map<string, PlayerState>();
  private startedAt: number | null = null;
  private finished = false;
  private timer!: Phaser.GameObjects.Text;
  private background!: Phaser.GameObjects.Image;

  constructor() {
    super("TargetRush");
  }

  preload() {
    this.load.image("rush-background", `${ASSETS}/background.png`);

    for (const kind of ["normal", "bonus", "penalty"]) {
      this.load.image(
        `rush-${kind}`,
        `${ASSETS}/sprites/target-${kind}.png`,
      );
    }
  }

  create() {
    this.targets = [];
    this.states.clear();
    this.startedAt = null;
    this.finished = false;

    inputAdapter.drainActions();

    this.background = this.add.image(0, 0, "rush-background")
      .setOrigin(0)
      .setDepth(-1);

    this.timer = this.add.text(0, 0, "", {
      fontSize: "24px",
      color: "#ffffff",
      backgroundColor: "#111827",
      padding: { x: 12, y: 8 },
    }).setOrigin(1, 0).setDepth(20);

    for (const player of this.players) {
      const color = Phaser.Display.Color
        .HexStringToColor(player.color).color;

      const reticle = this.add.graphics().setDepth(10);

      reticle.lineStyle(3, color, 1);
      reticle.strokeCircle(0, 0, 12);
      reticle.lineBetween(-20, 0, -7, 0);
      reticle.lineBetween(7, 0, 20, 0);
      reticle.lineBetween(0, -20, 0, -7);
      reticle.lineBetween(0, 7, 0, 20);

      const label = this.add.text(0, 0, `${player.name}: 0`, {
        color: player.color,
        fontSize: "18px",
        backgroundColor: "#111827",
        padding: { x: 10, y: 8 },
      }).setOrigin(0.5).setDepth(20);

      this.states.set(player.id, {
        score: 0,
        reticle,
        label,
      });
    }

    this.spawnTarget("normal", 0);
    this.spawnTarget("bonus", 0);
    this.spawnTarget("penalty", 0);

    this.events.once("shutdown", () => {
      this.targets = [];
      this.states.clear();
      this.finished = true;
    });
  }

  private radius(): number {
    return Phaser.Math.Clamp(
      Math.min(this.scale.width, this.scale.height) * 0.05,
      15,
      42,
    );
  }

  private randomKind(): TargetKind {
    const value = Math.random();

    if (value < 0.2) return "bonus";
    if (value < 0.4) return "penalty";

    return "normal";
  }

  private spawnTarget(kind: TargetKind, elapsed: number) {
    const W = this.scale.width;
    const H = this.scale.height;
    const radius = this.radius();

    if (W <= 0 || H <= 0) return;

    for (let attempt = 0; attempt < 20; attempt++) {
      const x = Phaser.Math.FloatBetween(0.1, 0.9);
      const y = Phaser.Math.FloatBetween(0.25, 0.79);

      const overlaps = this.targets.some((target) =>
        Math.hypot(
          (target.x - x) * W,
          (target.y - y) * H,
        ) < radius * 2.4,
      );

      if (overlaps) continue;

      const sprite = this.add.image(
        x * W,
        y * H,
        `rush-${kind}`,
      ).setDisplaySize(radius * 2, radius * 2);

      this.targets.push({
        kind,
        x,
        y,
        expiresAt: elapsed + LIFETIME[kind],
        sprite,
      });

      return;
    }
  }

  private removeTarget(target: Target) {
    target.sprite.destroy();
    this.targets = this.targets.filter((item) => item !== target);
  }

  update(time: number) {
    if (this.finished) return;

    if (this.startedAt === null) {
      this.startedAt = time;
    }

    const elapsed = time - this.startedAt;
    const remaining = Math.max(0, this.durationMs - elapsed);

    const W = this.scale.width;
    const H = this.scale.height;
    const radius = this.radius();

    this.background.setDisplaySize(W, H);

    this.timer
      .setPosition(W - 16, 16)
      .setText(`TIME: ${Math.ceil(remaining / 1000)}s`);

    if (remaining <= 0) {
      this.finished = true;

      for (const target of [...this.targets]) {
        this.removeTarget(target);
      }

      this.endRound(
        this.players.map((player) => ({
          playerId: player.id,
          score: this.states.get(player.id)?.score ?? 0,
        })),
      );

      return;
    }

    for (const target of [...this.targets]) {
      if (elapsed >= target.expiresAt) {
        this.removeTarget(target);
        continue;
      }

      target.sprite
        .setPosition(target.x * W, target.y * H)
        .setDisplaySize(radius * 2, radius * 2);
    }

    this.players.forEach((player, index) => {
      const state = this.states.get(player.id);
      if (!state) return;

      const pointer = inputAdapter.getPointer(player.id);

      const x = pointer
        ? (Phaser.Math.Clamp(pointer.x, -1, 1) + 1) * W / 2
        : W / 2 + index * 25;

      const y = pointer
        ? (Phaser.Math.Clamp(pointer.y, -1, 1) + 1) * H / 2
        : H / 2;

      state.reticle
        .setPosition(x, y)
        .setAlpha(inputAdapter.isStale(player.id) ? 0.5 : 1);

      state.label
        .setPosition(
          W * (index + 0.5) / this.players.length,
          H - 30,
        )
        .setText(`${player.name}: ${state.score}`);
    });

    for (const action of inputAdapter.drainActions()) {
      if (action.kind !== "fire") continue;

      const state = this.states.get(action.playerId);
      if (!state) continue;

      const x = (Phaser.Math.Clamp(action.x, -1, 1) + 1) * W / 2;
      const y = (Phaser.Math.Clamp(action.y, -1, 1) + 1) * H / 2;

      const target = this.targets.find((item) =>
        Math.hypot(
          item.x * W - x,
          item.y * H - y,
        ) <= radius,
      );

      if (!target) continue;

      state.score = Phaser.Math.Clamp(
        state.score + POINTS[target.kind],
        -100000,
        100000,
      );

      this.removeTarget(target);
    }

    const missing = 6 - this.targets.length;

    for (let i = 0; i < missing; i++) {
      this.spawnTarget(this.randomKind(), elapsed);
    }
  }
}