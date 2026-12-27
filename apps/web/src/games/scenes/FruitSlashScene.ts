import Phaser from "phaser";
import { angleToVector, type ActionRelay } from "@wiiwooh/shared";
import { inputAdapter } from "../systems/InputAdapter";
import type { ScenePlayer } from "../types";
import { GameScene } from "./GameScene";

type Swing = Extract<ActionRelay, { kind: "swing" }>;
type Seat = {
  id: string;
  name: string;
  color: string;
  score: number;
  streak: number;
  cursor: Phaser.GameObjects.Text;
  card: Phaser.GameObjects.Container;
  scoreText: Phaser.GameObjects.Text;
  streakText: Phaser.GameObjects.Text;
};

const SHAPES = ["⬤", "▲", "◆", "■"]; // one per seat, so nobody has to rely on colour alone
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
const BOMB = "fs-bomb";
const BOMB_PENALTY = 30;
const COMBO_SHOUTS = ["", "", "JUICY!", "DELICIOUS!", "FRUIT SALAD!"]; // by fruit cut in one swing
const STREAK_SHOUTS: Record<number, string> = {
  3: "is on fire!",
  5: "is unstoppable!",
  8: "is a legend!",
};
const RUSH_FROM = 0.75; // the last quarter of the round throws much faster

const toColor = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

/** True when a slash of half-length `reach` touches a circle whose centre is (dx, dy) from the pointer. */
export function slashHits(
  dx: number,
  dy: number,
  angle: number,
  reach: number,
  radius: number,
): boolean {
  const dir = angleToVector(angle);
  const along = Math.abs(dx * dir.x + dy * dir.y);
  const across = dx * dir.y - dy * dir.x;
  return Math.hypot(Math.max(along - reach, 0), across) <= radius;
}

/** 1, 2, 3 fruit in one swing = 10, 30, 50. Bombs always cost, even at zero. */
export function swingScore(fruit: number, bombs: number): number {
  return (fruit > 0 ? fruit * 20 - 10 : 0) - bombs * BOMB_PENALTY;
}

export class FruitSlashScene extends GameScene {
  private seats: Seat[] = [];
  private waves = 0;
  private rush = false;
  private background!: Phaser.GameObjects.Image;
  private targets!: Phaser.Physics.Arcade.Group;
  private timeBar!: Phaser.GameObjects.Rectangle;
  private timerPanel!: Phaser.GameObjects.Container;
  private timerText!: Phaser.GameObjects.Text;
  private banner?: Phaser.GameObjects.Text;
  private clock!: Phaser.Time.TimerEvent;

  constructor() {
    super({ key: "FruitSlash", physics: { default: "arcade", arcade: { fixedStep: false } } });
  }

  preload() {
    this.load.setPath("/assets/fruit-slash/").setPrefix("fs-");
    this.load.image("background", "background.png");
    for (const name of ["bomb", "explosion", "slash-trail"])
      this.load.image(name, `sprites/${name}.png`);
    for (let i = 1; i <= 5; i++) {
      for (const part of ["", "-left", "-right"])
        this.load.image(`fruit-${i}${part}`, `sprites/fruit-${i}${part}.png`);
    }
    for (const name of ["slice", "bomb", "miss", "tick", "round-end"])
      this.load.audio(name, `audio/${name}.ogg`);
  }

  create() {
    inputAdapter.drainActions(); // drop swings queued before the round
    this.waves = 0;
    this.rush = false;
    this.background = this.add.image(0, 0, "fs-background");
    this.targets = this.physics.add.group();
    this.timeBar = this.add.rectangle(0, 0, 1, 6, 0x14d9b5).setOrigin(0).setDepth(3);
    this.timerText = this.label("", "34px", "#ffffff").setY(10);
    const timerLabel = this.label("TIME LEFT", "12px", "#c5cbdb").setY(-18);
    this.timerPanel = this.add
      .container(0, 0, [this.panel(124, 0x14d9b5), timerLabel, this.timerText])
      .setDepth(3);
    this.seats = this.players.map((p, i) => this.addSeat(p, SHAPES[i]));

    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
      this.time.removeAllEvents();
    });

    this.clock = this.time.delayedCall(this.durationMs, () => this.finish());
    this.time.delayedCall(200, () => this.throwWave());
  }

  update() {
    const playing = this.clock.getRemaining() > 0;
    for (const action of inputAdapter.drainActions()) {
      if (playing && action.kind === "swing") this.swing(action);
    }

    const { height: H } = this.scale;
    for (const target of [...this.targets.getChildren()] as Phaser.Physics.Arcade.Image[]) {
      if (target.y > H + target.displayHeight) target.destroy();
    }
    for (const seat of this.seats) {
      const at = this.pointerOf(seat.id);
      seat.cursor.setVisible(!!at).setAlpha(inputAdapter.isStale(seat.id) ? 0.3 : 1);
      if (at) seat.cursor.setPosition(at.x, at.y);
    }

    const progress = this.clock.getProgress();
    this.timeBar.setScale(this.scale.width * (1 - progress), 1);
    if (!this.rush && progress >= RUSH_FROM) {
      this.rush = true;
      this.timeBar.setFillStyle(0xfbbf24);
      this.announce("FINAL RUSH!", "#fbbf24");
    }
    const left = `${Math.ceil(this.clock.getRemainingSeconds())}`;
    if (left !== this.timerText.text) {
      this.timerText.setText(left);
      if (playing && Number(left) <= 3) {
        this.timerText.setColor("#f87171");
        this.play("tick");
      }
    }
  }

  /** Sizes scale with the shorter side, so the game reads the same on a laptop and a TV. */
  private get unit() {
    return Math.min(this.scale.width, this.scale.height);
  }

  private pointerOf(playerId: string) {
    const p = inputAdapter.getPointer(playerId);
    return p && { x: ((p.x + 1) / 2) * this.scale.width, y: ((p.y + 1) / 2) * this.scale.height };
  }

  /** Throws a cluster that peaks together, so one good swing can catch several. Every second wave has a bomb. */
  private throwWave() {
    const { width: W, height: H } = this.scale;
    const gravity = this.physics.world.gravity.y;
    const size = this.unit * 0.22;
    const count = 3 + Math.floor(this.seats.length / 3);
    const bombAt = this.waves++ % 2 ? Phaser.Math.Between(0, 1) * (count - 1) : -1; // at an edge, so it can be avoided
    const from = Phaser.Math.FloatBetween(0.2, 0.8) * W;
    const to = Phaser.Math.FloatBetween(0.2, 0.8) * W;
    const rise = Phaser.Math.FloatBetween(0.6, 0.85) * H;

    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * size;
      const speed = Math.sqrt(2 * gravity * (rise + Phaser.Math.FloatBetween(-0.08, 0.08) * H));
      const key = i === bombAt ? BOMB : `fs-fruit-${Phaser.Math.Between(1, 5)}`;
      const target: Phaser.Physics.Arcade.Image = this.targets.create(
        from + spread,
        H + size / 2,
        key,
      );
      target.setDisplaySize(size, size).setAngularVelocity(Phaser.Math.Between(-120, 120));
      target.setVelocity(((to - from) * gravity) / (2 * speed), -speed);
      // a halo lifts them off the wood: dark for fruit, red for bombs (WebGL only, skipped elsewhere)
      const [halo, width] = key === BOMB ? [0xff2d2f, 8] : [0x1a0f08, 4];
      target.enableFilters().filters?.internal.addGlow(halo, width);
    }
    const pause = Phaser.Math.Linear(1200, 800, this.clock.getProgress());
    this.time.delayedCall(this.rush ? 550 : pause, () => this.throwWave());
  }

  private swing({ playerId, angle, strength }: Swing) {
    const seat = this.seats.find((s) => s.id === playerId);
    if (!seat) return;

    const at = this.pointerOf(playerId) ?? { x: this.scale.width / 2, y: this.scale.height / 2 };
    const reach = this.unit * (0.07 + 0.1 * strength);
    for (const [thickness, tint] of [
      [0.03, toColor(seat.color)],
      [0.01, 0xffffff],
    ]) {
      const blade = this.add
        .ellipse(at.x, at.y, reach * 2, this.unit * thickness, tint)
        .setRotation(angle)
        .setDepth(2);
      this.fade(blade, 260, { scaleY: 0 });
    }

    const hits = (this.targets.getChildren() as Phaser.Physics.Arcade.Image[]).filter((t) => {
      const radius = t.displayWidth * (t.texture.key === BOMB ? 0.24 : 0.36); // fruit is forgiving, bombs are not
      return slashHits(t.x - at.x, t.y - at.y, angle, reach, radius);
    });
    if (hits.length === 0) {
      this.setStreak(seat, 0);
      return this.play("miss");
    }

    const bombs = hits.filter((t) => t.texture.key === BOMB);
    const fruit = hits.filter((t) => t.texture.key !== BOMB);
    bombs.forEach((bomb) => this.explode(bomb));
    fruit.forEach((f) => this.slice(f, angle));

    const points = swingScore(fruit.length, bombs.length);
    seat.score += points;
    seat.scoreText.setText(`${seat.score}`);
    this.tweens.add({ targets: seat.scoreText, scale: { from: 1.5, to: 1 }, duration: 200 });

    this.setStreak(seat, bombs.length ? 0 : seat.streak + 1);
    const shout = STREAK_SHOUTS[seat.streak];
    if (shout) this.announce(`${seat.name} ${shout}`, seat.color);

    const word = COMBO_SHOUTS[Math.min(fruit.length, COMBO_SHOUTS.length - 1)];
    const combo = word && `\n${fruit.length}× ${word}`;
    const text = bombs.length ? `${points}\nBOOM!` : `+${points}${combo}`;
    this.popup(text, "32px", bombs.length ? "#ff6b6b" : seat.color, at.x, at.y - this.unit * 0.1);
  }

  /** Swings in a row that cut fruit and no bomb. For show only: it does not change the score. */
  private setStreak(seat: Seat, streak: number) {
    seat.streak = streak;
    seat.streakText.setText(streak > 1 ? `🔥${streak}` : "");
  }

  /** One big message at a time, so shouts for two players never overlap. */
  private announce(text: string, color: string) {
    this.banner?.destroy();
    this.banner = this.popup(text, "44px", color, this.scale.width / 2, this.scale.height * 0.22);
  }

  /** Text that bounces in, then floats up and away. */
  private popup(text: string, fontSize: string, color: string, x: number, y: number) {
    const scale = this.unit / 720;
    const popup = this.label(text, fontSize, color).setPosition(x, y).setDepth(3);
    this.tweens.add({
      targets: popup,
      scale: { from: scale / 2, to: scale },
      duration: 250,
      ease: "Back.easeOut",
    });
    this.fade(popup, 500, { delay: 450, y: y - this.unit * 0.08 });
    return popup;
  }

  /** Splits a fruit exactly along the swing. The half sprites are drawn with a vertical cut, hence the quarter turn. */
  private slice(fruit: Phaser.Physics.Arcade.Image, angle: number) {
    let turn = angle - Math.PI / 2;
    if (Math.cos(turn - fruit.rotation) < 0) turn += Math.PI; // keep the fruit the way up it already was
    const apart = angleToVector(turn);
    const push = this.unit * 0.2;
    const velocity = fruit.body!.velocity;

    for (const [side, dir] of [
      ["left", -1],
      ["right", 1],
    ] as const) {
      const half = this.physics.add.image(fruit.x, fruit.y, `${fruit.texture.key}-${side}`);
      half
        .setDisplaySize(fruit.displayWidth, fruit.displayHeight)
        .setRotation(turn)
        .setAngularVelocity(dir * 60);
      half.setVelocity(velocity.x + dir * apart.x * push, velocity.y + dir * apart.y * push);
      this.fade(half, 900);
    }
    const spark = this.add.image(fruit.x, fruit.y, "fs-slash-trail").setScale(fruit.scale * 0.5);
    this.fade(spark, 250, { scale: fruit.scale });
    fruit.destroy();
    this.play("slice");
  }

  private explode(bomb: Phaser.Physics.Arcade.Image) {
    const boom = this.add.image(bomb.x, bomb.y, "fs-explosion").setScale(bomb.scale);
    this.fade(boom, 450, { scale: bomb.scale * 2.5 });
    bomb.destroy();
    this.play("bomb");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      this.cameras.main.shake(180, 0.008);
  }

  private finish() {
    this.time.removeAllEvents();
    this.play("round-end");
    this.label("TIME'S UP!", "64px", "#ffffff")
      .setPosition(this.scale.width / 2, this.scale.height / 2)
      .setDepth(3);
    this.endRound(this.seats.map((s) => ({ playerId: s.id, score: s.score })));
  }

  private addSeat({ id, name, color }: ScenePlayer, shape: string): Seat {
    const nameText = this.label(`${shape} ${name}`, "17px", color).setY(-16);
    nameText.setScale(Math.min(1, 170 / nameText.width)); // long names shrink to fit
    const scoreText = this.label("0", "28px", "#ffffff").setY(12);
    const streakText = this.label("", "15px", "#fbbf24").setPosition(70, 12);
    const parts = [this.panel(190, toColor(color)), nameText, scoreText, streakText];
    const card = this.add.container(0, 0, parts).setDepth(3);
    const cursor = this.label(`${shape}\n${name}`, "20px", color).setOrigin(0.5, 0.25).setDepth(3);
    return { id, name, color, score: 0, streak: 0, cursor, card, scoreText, streakText };
  }

  private panel(width: number, border: number) {
    const panel = this.add.rectangle(0, 0, width, 64, 0x121526, 0.92).setRounded(12);
    return panel.setStrokeStyle(2, border);
  }

  private label(text: string, fontSize: string, color: string) {
    const style = {
      fontFamily: FONT,
      fontStyle: "bold",
      fontSize,
      color,
      stroke: "#0d1117",
      strokeThickness: 5,
      align: "center",
    };
    return this.add.text(0, 0, text, style).setOrigin(0.5);
  }

  private fade(target: Phaser.GameObjects.GameObject, duration: number, props: object = {}) {
    this.tweens.add({
      targets: target,
      alpha: 0,
      duration,
      ...props,
      onComplete: () => target.destroy(),
    });
  }

  private play(name: string) {
    // not every browser can decode the .ogg files; play without sound there
    if (this.cache.audio.exists(`fs-${name}`)) this.sound.play(`fs-${name}`, { volume: 0.5 });
  }

  private layout() {
    const { width: W, height: H } = this.scale;
    const scale = Math.min(this.unit / 720, W / (this.seats.length * 210));
    this.physics.world.gravity.y = H * 1.1;
    this.background
      .setPosition(W / 2, H / 2)
      .setScale(1.03 * Math.max(W / this.background.width, H / this.background.height));
    this.timerPanel.setPosition(W / 2, 46 * scale).setScale(scale);
    this.seats.forEach(({ card, cursor }, i) => {
      card
        .setPosition(W / 2 + (i - (this.seats.length - 1) / 2) * 204 * scale, H - 44 * scale)
        .setScale(scale);
      cursor.setScale(scale);
    });
  }
}
