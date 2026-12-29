import { sfx } from "./audio";

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 430;

const PLAYER_X = 150;
const PLAYER_W = 46;
const PLAYER_H = 66;
const SLIDE_H = 34;
const GRAVITY = 2600;
const JUMP_V = 900;
const DOUBLE_JUMP_V = 790;
const SLIDE_TIME = 0.55;
const PX_PER_METER = 22;

export type RunStatus = "idle" | "running" | "paused" | "gameover";
export type DifficultyId = "easy" | "normal" | "hard";

export interface RunSnapshot {
  status: RunStatus;
  score: number;
  distance: number;
  coins: number;
  speed: number;
  level: number;
}

export interface RunGameCallbacks {
  onSnapshot: (snapshot: RunSnapshot) => void;
  onGameOver: (snapshot: RunSnapshot) => void;
}

export interface DifficultyConfig {
  label: string;
  tagline: string;
  startSpeed: number;
  maxSpeed: number;
  accel: number;
  scoreRate: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    label: "悠闲慢跑",
    tagline: "节奏舒缓，先熟悉手感",
    startSpeed: 330,
    maxSpeed: 600,
    accel: 7,
    scoreRate: 1,
  },
  normal: {
    label: "霓虹快跑",
    tagline: "标准速度，越跑越快",
    startSpeed: 430,
    maxSpeed: 830,
    accel: 13,
    scoreRate: 1.5,
  },
  hard: {
    label: "极速狂奔",
    tagline: "开局即冲刺，容错极低",
    startSpeed: 530,
    maxSpeed: 1020,
    accel: 19,
    scoreRate: 2.2,
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ["easy", "normal", "hard"];

type ObstacleKind = "crate" | "pylon" | "drone";

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
}

interface CoinItem {
  id: number;
  x: number;
  y: number;
  spin: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface Building {
  x: number;
  w: number;
  h: number;
  seed: number;
}

interface CityLayer {
  buildings: Building[];
  width: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class RunGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: RunGameCallbacks;

  private raf = 0;
  private lastFrame = 0;
  private scale = 1;
  private observer: ResizeObserver | null = null;
  private lastEmit = 0;

  private status: RunStatus = "idle";
  private muted = false;
  private difficulty: DifficultyId = "normal";

  private time = 0;
  private elapsed = 0;
  private bgTravel = 0;
  private meters = 0;
  private coins = 0;
  private speed = 0;
  private spawnGap = 560;
  private coinTimer = 1.2;
  private dustTimer = 0;
  private shake = 0;
  private flash = 0;
  private gameOverAt = 0;
  private obstacleSeq = 0;
  private coinSeq = 0;

  private player = {
    y: GROUND_Y,
    vy: 0,
    jumps: 2,
    onGround: true,
    sliding: false,
    slideLeft: 0,
    phase: 0,
    jumpBuffer: 0,
  };

  private obstacles: Obstacle[] = [];
  private coinItems: CoinItem[] = [];
  private particles: Particle[] = [];
  private stars: Star[] = [];
  private farCity: CityLayer;
  private nearCity: CityLayer;

  constructor(canvas: HTMLCanvasElement, callbacks: RunGameCallbacks) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context is not available");
    this.canvas = canvas;
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.stars = this.createStars();
    this.farCity = this.createCity(9142, 1440, 46, 130, 34, 70);
    this.nearCity = this.createCity(3377, 1600, 70, 210, 52, 110);

    this.resize();
    window.addEventListener("resize", this.resize);
    window.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("visibilitychange", this.onVisibility);

    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(canvas);
    }

    this.raf = requestAnimationFrame(this.frame);
    this.emit(true);
  }

  /* ------------------------------- public API ------------------------------ */

  start(difficulty?: DifficultyId) {
    if (difficulty) this.difficulty = difficulty;
    const config = DIFFICULTIES[this.difficulty];

    this.status = "running";
    this.elapsed = 0;
    this.meters = 0;
    this.coins = 0;
    this.speed = config.startSpeed;
    this.spawnGap = 620;
    this.coinTimer = 1;
    this.dustTimer = 0;
    this.shake = 0;
    this.flash = 0;
    this.gameOverAt = 0;
    this.obstacles = [];
    this.coinItems = [];
    this.particles = [];
    this.player = {
      y: GROUND_Y,
      vy: 0,
      jumps: 2,
      onGround: true,
      sliding: false,
      slideLeft: 0,
      phase: 0,
      jumpBuffer: 0,
    };

    if (!this.muted) sfx.start();
    this.emit(true);
  }

  reset() {
    this.status = "idle";
    this.elapsed = 0;
    this.meters = 0;
    this.coins = 0;
    this.speed = 0;
    this.spawnGap = 620;
    this.coinTimer = 1;
    this.shake = 0;
    this.flash = 0;
    this.obstacles = [];
    this.coinItems = [];
    this.particles = [];
    this.player = {
      y: GROUND_Y,
      vy: 0,
      jumps: 2,
      onGround: true,
      sliding: false,
      slideLeft: 0,
      phase: 0,
      jumpBuffer: 0,
    };
    this.emit(true);
  }

  togglePause() {
    if (this.status === "running") {
      this.status = "paused";
      this.emit(true);
    } else if (this.status === "paused") {
      this.status = "running";
      this.emit(true);
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    this.observer = null;
  }

  /* -------------------------------- lifecycle ----------------------------- */

  private resize = () => {
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, rect.width || VIEW_W);
    const cssHeight = cssWidth * (VIEW_H / VIEW_W);

    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round(cssHeight * dpr);
    this.scale = (cssWidth / VIEW_W) * dpr;
  };

  private onVisibility = () => {
    if (document.hidden && this.status === "running") {
      this.status = "paused";
      this.emit(true);
    }
  };

  private isTypingTarget(target: EventTarget | null) {
    const element = target as HTMLElement | null;
    if (!element) return false;
    const tag = element.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || element.isContentEditable;
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (this.isTypingTarget(event.target)) return;

    const { code } = event;
    const controlled = ["Space", "ArrowUp", "ArrowDown", "KeyW", "KeyS", "KeyP", "Escape", "Enter"];
    if (controlled.includes(code)) event.preventDefault();

    if (code === "Space" || code === "ArrowUp" || code === "KeyW" || code === "Enter") {
      this.pressAction();
    } else if (code === "ArrowDown" || code === "KeyS") {
      this.pressSlide();
    } else if (code === "KeyP" || code === "Escape") {
      this.togglePause();
    }
  };

  /* --------------------------------- input -------------------------------- */

  pressAction() {
    if (this.status === "idle") {
      this.start();
      return;
    }
    if (this.status === "paused") {
      this.status = "running";
      this.emit(true);
      return;
    }
    if (this.status === "gameover") {
      if (this.time - this.gameOverAt > 0.45) this.start();
      return;
    }
    this.tryJump();
  }

  pressSlide() {
    if (this.status === "idle") {
      this.start();
      return;
    }
    if (this.status !== "running") return;

    const player = this.player;
    if (player.onGround) {
      player.sliding = true;
      player.slideLeft = SLIDE_TIME;
      this.spawnDust(5);
      if (!this.muted) sfx.slide();
    } else if (player.vy < 900) {
      player.vy = 1250;
    }
  }

  private tryJump() {
    const player = this.player;
    if (player.onGround) {
      player.vy = -JUMP_V;
      player.onGround = false;
      player.jumps = 1;
      player.sliding = false;
      player.jumpBuffer = 0;
      this.spawnDust(7);
      if (!this.muted) sfx.jump();
    } else if (player.jumps > 0) {
      player.vy = -DOUBLE_JUMP_V;
      player.jumps -= 1;
      player.jumpBuffer = 0;
      this.spawnBurst(PLAYER_X + PLAYER_W / 2, player.y - 6, 10, "#67e8f9", 130);
      if (!this.muted) sfx.doubleJump();
    } else {
      player.jumpBuffer = 0.13;
    }
  }

  /* --------------------------------- loop --------------------------------- */

  private frame = (now: number) => {
    const raw = this.lastFrame ? (now - this.lastFrame) / 1000 : 0;
    this.lastFrame = now;
    const dt = Math.min(raw, 0.05);

    this.time += dt;

    if (this.status === "running") {
      this.update(dt);
    } else if (this.status === "idle") {
      this.bgTravel += dt * 55;
      this.player.phase += dt * 4.5;
      this.player.y = GROUND_Y - Math.abs(Math.sin(this.time * 1.6)) * 5;
    }

    if (this.status !== "paused") {
      this.updateParticles(dt);
    }

    this.shake = Math.max(0, this.shake - dt * 42);
    this.flash = Math.max(0, this.flash - dt * 1.8);

    this.render();
    this.emit();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    const config = DIFFICULTIES[this.difficulty];
    this.elapsed += dt;
    this.speed = Math.min(config.maxSpeed, this.speed + config.accel * dt);

    const move = this.speed * dt;
    this.bgTravel += move;
    this.meters += move / PX_PER_METER;

    this.updatePlayer(dt);
    this.updateObstacles(move);
    this.updateCoins(dt, move);

    this.dustTimer -= dt;
    if (this.player.onGround && this.dustTimer <= 0) {
      this.spawnDust(1);
      this.dustTimer = 0.075;
    }
  }

  private updatePlayer(dt: number) {
    const player = this.player;

    if (player.sliding) {
      player.slideLeft -= dt;
      if (player.slideLeft <= 0) player.sliding = false;
    }

    if (player.jumpBuffer > 0) {
      player.jumpBuffer -= dt;
      if (player.onGround) this.tryJump();
    }

    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;

    if (player.y >= GROUND_Y) {
      if (!player.onGround && player.vy > 320) this.spawnDust(5);
      player.y = GROUND_Y;
      player.vy = 0;
      player.onGround = true;
      player.jumps = 2;
    } else {
      player.onGround = false;
    }

    const stride = player.onGround ? 1 : 0.35;
    player.phase += dt * (7 + this.speed * 0.011) * stride;
  }

  private updateObstacles(move: number) {
    for (const obstacle of this.obstacles) {
      obstacle.x -= move;
    }
    this.obstacles = this.obstacles.filter((obstacle) => obstacle.x + obstacle.w > -90);

    this.spawnGap -= move;
    if (this.spawnGap <= 0) {
      this.spawnObstacle();
      this.spawnGap = 400 + Math.random() * 300 + this.speed * 0.5;
    }

    for (const obstacle of this.obstacles) {
      if (this.collides(obstacle)) {
        this.crash();
        return;
      }
    }
  }

  private updateCoins(dt: number, move: number) {
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) {
      this.spawnCoins();
      this.coinTimer = 1.7 + Math.random() * 1.9;
    }

    const centerX = PLAYER_X + PLAYER_W / 2;
    const centerY = this.player.y - this.playerHeight() / 2;

    for (const coin of this.coinItems) {
      coin.x -= move;
      coin.spin += dt * 7;
      if (Math.abs(coin.x - centerX) < 26 && Math.abs(coin.y - centerY) < 34) {
        coin.x = -999;
        this.collectCoin(coin);
      }
    }

    this.coinItems = this.coinItems.filter((coin) => coin.x > -60);
  }

  /* -------------------------------- spawning ------------------------------ */

  private spawnObstacle() {
    const roll = Math.random();
    const canDrone = this.elapsed > 7;
    let kind: ObstacleKind = roll < 0.55 ? "crate" : "pylon";
    if (canDrone && roll > 0.74) kind = "drone";

    const id = ++this.obstacleSeq;
    let obstacle: Obstacle;

    if (kind === "crate") {
      const w = 40 + Math.random() * 18;
      const h = 42 + Math.random() * 26;
      obstacle = { id, kind, x: VIEW_W + 60, y: GROUND_Y - h, w, h, seed: Math.random() * 100 };
    } else if (kind === "pylon") {
      const w = 28 + Math.random() * 8;
      const h = 66 + Math.random() * 20;
      obstacle = { id, kind, x: VIEW_W + 60, y: GROUND_Y - h, w, h, seed: Math.random() * 100 };
    } else {
      const w = 58 + Math.random() * 16;
      const h = 30;
      obstacle = { id, kind, x: VIEW_W + 60, y: GROUND_Y - 44 - h, w, h, seed: Math.random() * 100 };
    }

    this.obstacles.push(obstacle);
  }

  private spawnCoins() {
    const count = 4 + Math.floor(Math.random() * 3);
    const spacing = 44;
    const arc = Math.random() > 0.45;
    const baseY = GROUND_Y - 84 - Math.random() * 26;
    const startX = VIEW_W + 70;

    for (let i = 0; i < count; i++) {
      const progress = count === 1 ? 0 : i / (count - 1);
      const y = arc ? baseY - Math.sin(progress * Math.PI) * 66 : baseY;
      this.coinItems.push({
        id: ++this.coinSeq,
        x: startX + i * spacing,
        y,
        spin: i * 0.5,
      });
    }
  }

  private collectCoin(coin: CoinItem) {
    this.coins += 1;
    this.spawnBurst(coin.x, coin.y, 12, "#fbbf24", 170);
    if (!this.muted) sfx.coin();
    this.emit(true);
  }

  /* ------------------------------- collision ------------------------------ */

  private playerHeight() {
    return this.player.sliding ? SLIDE_H : PLAYER_H;
  }

  private collides(obstacle: Obstacle) {
    if (this.status !== "running") return false;

    const height = this.playerHeight();
    const left = PLAYER_X + 8;
    const right = PLAYER_X + PLAYER_W - 9;
    const top = this.player.y - height + 5;
    const bottom = this.player.y - 3;

    return (
      left < obstacle.x + obstacle.w - 4 &&
      right > obstacle.x + 4 &&
      top < obstacle.y + obstacle.h - 3 &&
      bottom > obstacle.y + 3
    );
  }

  private crash() {
    this.status = "gameover";
    this.gameOverAt = this.time;
    this.shake = 18;
    this.flash = 0.7;
    this.player.sliding = false;
    this.spawnBurst(PLAYER_X + PLAYER_W / 2, this.player.y - 30, 26, "#fb7185", 320);
    if (!this.muted) sfx.hit();

    const snapshot = this.snapshot();
    this.emit(true);
    this.callbacks.onGameOver(snapshot);
  }

  /* -------------------------------- particles ----------------------------- */

  private spawnDust(amount: number) {
    for (let i = 0; i < amount; i++) {
      this.particles.push({
        x: PLAYER_X + 10 + Math.random() * 18,
        y: GROUND_Y - 4 - Math.random() * 8,
        vx: -60 - Math.random() * 140,
        vy: -30 - Math.random() * 90,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: 2 + Math.random() * 3,
        color: "rgba(148, 197, 255, 0.75)",
        gravity: 160,
      });
    }
  }

  private spawnBurst(x: number, y: number, amount: number, color: string, speed: number) {
    for (let i = 0; i < amount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const power = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power - 40,
        life: 0.4 + Math.random() * 0.5,
        maxLife: 0.9,
        size: 2 + Math.random() * 3.5,
        color,
        gravity: 420,
      });
    }
  }

  private updateParticles(dt: number) {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
      particle.vx *= 0.985;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  /* --------------------------------- state -------------------------------- */

  private get score() {
    return Math.floor(this.meters * DIFFICULTIES[this.difficulty].scoreRate) + this.coins * 15;
  }

  private get level() {
    const config = DIFFICULTIES[this.difficulty];
    return clamp(1 + Math.floor((this.speed - config.startSpeed) / 110), 1, 5);
  }

  private snapshot(): RunSnapshot {
    return {
      status: this.status,
      score: this.score,
      distance: Math.floor(this.meters),
      coins: this.coins,
      speed: Math.round(this.speed),
      level: this.level,
    };
  }

  private emit(force = false) {
    const now = performance.now();
    if (!force && now - this.lastEmit < 90) return;
    this.lastEmit = now;
    this.callbacks.onSnapshot(this.snapshot());
  }

  /* -------------------------------- scenery ------------------------------- */

  private createStars(): Star[] {
    const rand = mulberry32(20260101);
    return Array.from({ length: 80 }, () => ({
      x: rand() * VIEW_W,
      y: rand() * (GROUND_Y - 120),
      r: 0.6 + rand() * 1.7,
      phase: rand() * Math.PI * 2,
    }));
  }

  private createCity(seed: number, width: number, minH: number, maxH: number, minW: number, maxW: number): CityLayer {
    const rand = mulberry32(seed);
    const buildings: Building[] = [];
    let x = 0;

    while (x < width) {
      const w = minW + rand() * (maxW - minW);
      const h = minH + rand() * (maxH - minH);
      buildings.push({ x, w, h, seed: Math.floor(rand() * 997) });
      x += w + 8 + rand() * 26;
    }

    return { buildings, width: x };
  }

  private drawBackground() {
    const ctx = this.ctx;

    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, "#05060f");
    sky.addColorStop(0.42, "#0c1030");
    sky.addColorStop(0.76, "#291550");
    sky.addColorStop(1, "#4d1c53");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

    for (const star of this.stars) {
      const alpha = 0.22 + 0.6 * (0.5 + 0.5 * Math.sin(this.time * 1.7 + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#dbeafe";
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const moonX = 762;
    const moonY = 128;
    const halo = ctx.createRadialGradient(moonX, moonY, 24, moonX, moonY, 210);
    halo.addColorStop(0, "rgba(255,94,168,0.34)");
    halo.addColorStop(0.45, "rgba(168,85,247,0.15)");
    halo.addColorStop(1, "rgba(168,85,247,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 220, moonY - 220, 440, 440);

    const moon = ctx.createLinearGradient(moonX - 44, moonY - 44, moonX + 44, moonY + 44);
    moon.addColorStop(0, "#ffe6f4");
    moon.addColorStop(1, "#ff9ad5");
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
    ctx.fill();

    const horizon = ctx.createRadialGradient(480, GROUND_Y, 30, 480, GROUND_Y, 560);
    horizon.addColorStop(0, "rgba(56,232,255,0.22)");
    horizon.addColorStop(1, "rgba(56,232,255,0)");
    ctx.fillStyle = horizon;
    ctx.fillRect(0, GROUND_Y - 260, VIEW_W, 300);

    this.drawCity(this.farCity, 0.12, "#151a3d", false);
    this.drawSpeedLines();
    this.drawCity(this.nearCity, 0.3, "#0b1029", true);
  }

  private drawCity(layer: CityLayer, parallax: number, color: string, windows: boolean) {
    const ctx = this.ctx;
    const offset = -((this.bgTravel * parallax) % layer.width);

    for (let copy = 0; copy < 2; copy++) {
      const baseX = offset + copy * layer.width;
      for (const building of layer.buildings) {
        const x = baseX + building.x;
        if (x + building.w < -40 || x > VIEW_W + 40) continue;

        const top = GROUND_Y - building.h;
        ctx.fillStyle = color;
        ctx.fillRect(x, top, building.w, building.h);

        ctx.fillStyle = "rgba(148,163,255,0.28)";
        ctx.fillRect(x, top, building.w, 2);

        if (!windows) continue;

        const columns = Math.floor((building.w - 10) / 12);
        const rows = Math.floor((building.h - 16) / 16);
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < columns; col++) {
            const hash = (Math.floor(building.x) + row * 37 + col * 53 + building.seed) % 9;
            if (hash > 2) continue;
            ctx.globalAlpha = 0.3 + (hash / 9) * 0.55;
            ctx.fillStyle = hash === 0 ? "#67e8f9" : "#fde68a";
            ctx.fillRect(x + 6 + col * 12, top + 10 + row * 16, 5, 7);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  private drawSpeedLines() {
    if (this.speed < 540) return;
    const ctx = this.ctx;
    const intensity = clamp((this.speed - 540) / 400, 0, 1);

    ctx.strokeStyle = `rgba(148,233,255,${0.16 * intensity})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = 70 + ((i * 89 + this.time * 40) % 300);
      const length = 50 + ((i * 53) % 80);
      const x = VIEW_W - ((this.time * this.speed * 0.85 + i * 211) % (VIEW_W + 260));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length, y);
      ctx.stroke();
    }
  }

  private drawGround() {
    const ctx = this.ctx;

    const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
    ground.addColorStop(0, "#0d1430");
    ground.addColorStop(1, "#04060f");
    ctx.fillStyle = ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

    ctx.save();
    ctx.shadowColor = "rgba(56,232,255,0.85)";
    ctx.shadowBlur = 18;
    const line = ctx.createLinearGradient(0, 0, VIEW_W, 0);
    line.addColorStop(0, "#38e8ff");
    line.addColorStop(0.5, "#a78bfa");
    line.addColorStop(1, "#ff5ea8");
    ctx.fillStyle = line;
    ctx.fillRect(0, GROUND_Y - 2, VIEW_W, 4);
    ctx.restore();

    const dashOffset = -((this.bgTravel * 1.15) % 88);
    ctx.fillStyle = "rgba(148,163,255,0.2)";
    for (let x = dashOffset - 88; x < VIEW_W + 88; x += 88) {
      ctx.fillRect(x, GROUND_Y + 34, 46, 5);
      ctx.fillRect(x + 22, GROUND_Y + 82, 28, 4);
    }

    const fog = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 60);
    fog.addColorStop(0, "rgba(167,139,250,0.16)");
    fog.addColorStop(1, "rgba(167,139,250,0)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 60);
  }

  /* -------------------------------- entities ------------------------------ */

  private drawObstacle(obstacle: Obstacle) {
    const ctx = this.ctx;
    ctx.save();

    if (obstacle.kind === "crate") {
      const gradient = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.h);
      gradient.addColorStop(0, "#fb7185");
      gradient.addColorStop(1, "#9f1239");

      ctx.shadowColor = "rgba(251,113,133,0.5)";
      ctx.shadowBlur = 16;
      roundRect(ctx, obstacle.x, obstacle.y, obstacle.w, obstacle.h, 8);
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(24,10,24,0.45)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 8, obstacle.y + obstacle.h * 0.36);
      ctx.lineTo(obstacle.x + obstacle.w - 8, obstacle.y + obstacle.h * 0.36);
      ctx.moveTo(obstacle.x + 8, obstacle.y + obstacle.h * 0.68);
      ctx.lineTo(obstacle.x + obstacle.w - 8, obstacle.y + obstacle.h * 0.68);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 2;
      roundRect(ctx, obstacle.x + 3, obstacle.y + 3, obstacle.w - 6, obstacle.h - 6, 6);
      ctx.stroke();
    } else if (obstacle.kind === "pylon") {
      const gradient = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, GROUND_Y);
      gradient.addColorStop(0, "#fbbf24");
      gradient.addColorStop(1, "#ef4444");

      ctx.shadowColor = "rgba(251,146,60,0.55)";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + obstacle.w / 2, obstacle.y);
      ctx.lineTo(obstacle.x + obstacle.w, GROUND_Y);
      ctx.lineTo(obstacle.x, GROUND_Y);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.beginPath();
      ctx.arc(obstacle.x + obstacle.w / 2, obstacle.y + 3, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(24,10,24,0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + obstacle.w * 0.28, GROUND_Y - 2);
      ctx.lineTo(obstacle.x + obstacle.w * 0.5, obstacle.y + 16);
      ctx.stroke();
    } else {
      const blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * 12));
      const bodyLight = ctx.createLinearGradient(obstacle.x, obstacle.y, obstacle.x, obstacle.y + obstacle.h);
      bodyLight.addColorStop(0, "#334155");
      bodyLight.addColorStop(1, "#0f172a");

      ctx.shadowColor = "rgba(56,232,255,0.35)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = bodyLight;
      ctx.beginPath();
      ctx.ellipse(
        obstacle.x + obstacle.w / 2,
        obstacle.y + obstacle.h / 2,
        obstacle.w / 2,
        obstacle.h / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(148,163,255,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 6, obstacle.y + 4);
      ctx.lineTo(obstacle.x + obstacle.w - 6, obstacle.y + 4);
      ctx.stroke();

      ctx.globalAlpha = blink;
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.arc(obstacle.x + obstacle.w - 9, obstacle.y + obstacle.h / 2, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawCoin(coin: CoinItem) {
    const ctx = this.ctx;
    const squish = 0.35 + Math.abs(Math.cos(coin.spin)) * 0.65;

    ctx.save();
    ctx.translate(coin.x, coin.y);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    glow.addColorStop(0, "rgba(251,191,36,0.45)");
    glow.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(squish, 1);
    const gradient = ctx.createLinearGradient(-12, -12, 12, 12);
    gradient.addColorStop(0, "#fef3c7");
    gradient.addColorStop(0.5, "#fbbf24");
    gradient.addColorStop(1, "#f59e0b");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawPlayer() {
    const ctx = this.ctx;
    const player = this.player;
    const height = this.playerHeight();
    const top = player.y - height;
    const x = PLAYER_X;
    const w = PLAYER_W;

    const airGap = Math.max(0, GROUND_Y - player.y);
    const shadowScale = clamp(1 - airGap / 420, 0.32, 1);
    ctx.save();
    ctx.globalAlpha = 0.4 * shadowScale;
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, GROUND_Y + 7, (w * 0.72) * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (player.sliding) {
      this.drawSlidePose(x, player.y, w);
    } else {
      this.drawRunPose(x, top, w, height);
    }

    ctx.restore();
  }

  private drawRunPose(x: number, top: number, w: number, height: number) {
    const ctx = this.ctx;
    const player = this.player;
    const bottom = top + height;
    const phase = player.phase;
    const airborne = !player.onGround;
    const hipX = x + w / 2;
    const hipY = bottom - 22;
    const shoulderY = top + 28;
    const swing = airborne ? 0 : Math.sin(phase);
    const lift = airborne ? 0.55 : 0;

    const scarfWave = Math.sin(this.time * 9) * 5;
    ctx.strokeStyle = "rgba(255,94,168,0.9)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 18, top + 26);
    ctx.bezierCurveTo(x - 4, top + 20 + scarfWave, x - 20, top + 34 + scarfWave * 0.6, x - 30, top + 24 + scarfWave);
    ctx.stroke();

    const backLegAngle = airborne ? -0.9 : swing * 0.85;
    const frontLegAngle = airborne ? 0.5 : -swing * 0.85;

    ctx.strokeStyle = "#1d4ed8";
    ctx.lineWidth = 8;
    for (const angle of [backLegAngle, frontLegAngle]) {
      const footX = hipX + Math.sin(angle) * 24;
      const footY = hipY + Math.cos(angle) * 24 - lift * 10;
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(footX, footY, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyGradient = ctx.createLinearGradient(x, top, x + w, bottom);
    bodyGradient.addColorStop(0, "#67e8f9");
    bodyGradient.addColorStop(1, "#0891b2");

    ctx.fillStyle = "#a855f7";
    roundRect(ctx, x + 1, top + 24, 12, 22, 5);
    ctx.fill();

    ctx.shadowColor = "rgba(56,232,255,0.45)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = bodyGradient;
    roundRect(ctx, x + 10, top + 21, 26, 33, 10);
    ctx.fill();
    ctx.shadowBlur = 0;

    const backArm = airborne ? -1.15 : -swing * 1.1;
    const frontArm = airborne ? 1.25 : swing * 1.1;
    ctx.strokeStyle = "#0e7490";
    ctx.lineWidth = 7;
    for (const angle of [backArm, frontArm]) {
      const handX = hipX + 2 + Math.sin(angle) * 20;
      const handY = shoulderY + Math.cos(angle) * 20;
      ctx.beginPath();
      ctx.moveTo(hipX + 1, shoulderY - 2);
      ctx.lineTo(handX, handY);
      ctx.stroke();
    }

    const headX = x + 26;
    const headY = top + 14;
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(headX, headY, 11.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(headX + 9, headY - 1, 5.6, -0.7, 1.1);
    ctx.fill();

    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(headX + 9, headY - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#a855f7";
    roundRect(ctx, headX - 12, headY - 14, 22, 7, 3.5);
    ctx.fill();
  }

  private drawSlidePose(x: number, bottom: number, w: number) {
    const ctx = this.ctx;

    ctx.strokeStyle = "rgba(255,94,168,0.85)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 12, bottom - 20);
    ctx.bezierCurveTo(x - 8, bottom - 18, x - 18, bottom - 8, x - 28, bottom - 16);
    ctx.stroke();

    ctx.strokeStyle = "#1d4ed8";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 12, bottom - 14);
    ctx.lineTo(x - 4, bottom - 6);
    ctx.stroke();

    const gradient = ctx.createLinearGradient(x, bottom - 30, x + w, bottom);
    gradient.addColorStop(0, "#67e8f9");
    gradient.addColorStop(1, "#0891b2");
    ctx.fillStyle = gradient;
    roundRect(ctx, x + 2, bottom - 30, w - 6, 26, 13);
    ctx.fill();

    ctx.fillStyle = "#a855f7";
    roundRect(ctx, x + 4, bottom - 32, 14, 12, 5);
    ctx.fill();

    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(x + w - 10, bottom - 26, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x + w - 3, bottom - 27, 5.4, -0.7, 1.1);
    ctx.fill();

    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(x + w - 3, bottom - 27, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(103,232,249,0.5)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 6 - i * 12, bottom - 4 - i * 3);
      ctx.lineTo(x - 24 - i * 12, bottom - 4 - i * 3);
      ctx.stroke();
    }
  }

  private drawParticles() {
    const ctx = this.ctx;
    for (const particle of this.particles) {
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawVignette() {
    const ctx = this.ctx;
    const vignette = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 220, VIEW_W / 2, VIEW_H / 2, 640);
    vignette.addColorStop(0, "rgba(2,6,23,0)");
    vignette.addColorStop(1, "rgba(2,6,23,0.62)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  private render() {
    const ctx = this.ctx;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    if (this.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    this.drawBackground();
    this.drawGround();

    for (const coin of this.coinItems) this.drawCoin(coin);
    for (const obstacle of this.obstacles) this.drawObstacle(obstacle);

    this.drawPlayer();
    this.drawParticles();
    this.drawVignette();

    ctx.restore();

    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(255,90,130,${this.flash * 0.32})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }
}
