import { Application, Container, Graphics } from 'pixi.js';
import type { ColorId } from './types';
import { PALETTE_DEFAULT, PRESSURE_SAME, PRESSURE_DIFF } from './types';
import {
  createBlob,
  updateBlob,
  addPressure,
  explode,
  blobRadius,
  explosionThreshold,
  type BlobState,
} from './Blob';
import {
  createOrb,
  launchOrb,
  updateOrb,
  isOrbOutOfBounds,
  orbBounds,
  type OrbState,
} from './Orb';
import {
  createBoard,
  updateBoard,
  boardToWorld,
  jiggleOffset,
  type BoardState,
} from './Board';
import {
  createShooter,
  setAimFromDrag,
  startDrag,
  endDrag,
  shuffleNextOrb,
  shooterLineY,
  type ShooterState,
} from './Shooter';
import { GAME_WIDTH, GAME_HEIGHT, MODIFIER_DURATION_MS, MODIFIER_CHANCE } from './constants';
import { COLORS } from './types';
import type { ModifierType } from './types';

const BLOB_SPAWN_INTERVAL = 2.5;
const MODIFIER_CHECK_INTERVAL = 12;
const INITIAL_BLOBS = 8;
const MIN_BLOB_DIST = 100;

export type GameEvent = 'score' | 'gameover' | 'explosion';

export interface FluxDropGameOptions {
  onScore?: (score: number) => void;
  onGameOver?: (score: number) => void;
  onExplosion?: (combo: number) => void;
  onHitSame?: () => void;
  onHitWrong?: () => void;
  onShoot?: () => void;
  onFrame?: (score: number, gameOver: boolean, combo: number) => void;
}

export class FluxDropGame {
  private app: Application | null = null;
  private boardState: BoardState;
  private blobs: BlobState[] = [];
  private orb: OrbState | null = null;
  private shooter: ShooterState;
  private score = 0;
  private spawnTimer = 0;
  private modifierTimer = 0;
  private activeModifier: ModifierType = null;
  private modifierEndTime = 0;
  private gameOver = false;
  private options: FluxDropGameOptions;
  private container: Container;
  private boardContainer: Container;
  private blobGraphics: Map<number, Graphics> = new Map();
  private orbGraphic: Graphics | null = null;
  private shooterGraphic: Graphics | null = null;
  private aimLine: Graphics | null = null;
  private dangerLine: Graphics | null = null;
  private particles: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: number; r: number }[] = [];
  private particleGraphic: Graphics | null = null;
  private palette = { ...PALETTE_DEFAULT };
  private comboCount = 0;
  private comboResetTimer = 0;

  constructor(private mount: HTMLElement, options: FluxDropGameOptions = {}) {
    this.options = options;
    this.boardState = createBoard();
    this.shooter = createShooter();
    this.container = new Container();
    this.boardContainer = new Container();
  }

  async init(): Promise<void> {
    this.app = new Application();
    await this.app.init({
      resizeTo: this.mount,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      autoDensity: true,
      background: 0x0d0d12,
      antialias: true,
    });
    this.mount.appendChild(this.app.canvas);
    this.app.stage.addChild(this.container);
    this.container.addChild(this.boardContainer);
    this.app.ticker.add((ticker) => this.tick(ticker.elapsedMS));

    this.orbGraphic = new Graphics();
    this.container.addChild(this.orbGraphic);
    this.aimLine = new Graphics();
    this.container.addChild(this.aimLine);
    this.dangerLine = new Graphics();
    this.container.addChild(this.dangerLine);
    this.shooterGraphic = new Graphics();
    this.container.addChild(this.shooterGraphic);
    this.particleGraphic = new Graphics();
    this.boardContainer.addChild(this.particleGraphic);

    this.setupInput();
    this.spawnInitialBlobs();
    this.drawShooter();
  }

  private setupInput(): void {
    const onDown = (e: PointerEvent) => {
      if (this.gameOver) return;
      const { x, y } = this.screenToWorld(e.clientX, e.clientY);
      startDrag(this.shooter, x, y);
    };
    const onMove = (e: PointerEvent) => {
      if (this.shooter.dragStart === null) return;
      const { x, y } = this.screenToWorld(e.clientX, e.clientY);
      setAimFromDrag(this.shooter, x, y);
    };
    const onUp = (e: PointerEvent) => {
      if (this.gameOver) return;
      const wasDrag = endDrag(this.shooter);
      if (wasDrag && this.shooter.canShoot && !this.orb?.active) {
        this.fireOrb();
      }
    };
    this.mount.addEventListener('pointerdown', onDown, { passive: true });
    this.mount.addEventListener('pointermove', onMove, { passive: true });
    this.mount.addEventListener('pointerup', onUp, { passive: true });
    this.mount.addEventListener('pointercancel', onUp, { passive: true });
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.mount.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (rect.width - GAME_WIDTH / scale) / 2;
    const offsetY = (rect.height - GAME_HEIGHT / scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) * scale,
      y: (clientY - rect.top - offsetY) * scale,
    };
  }

  private spawnInitialBlobs(): void {
    for (let i = 0; i < INITIAL_BLOBS; i++) {
      this.trySpawnBlob();
    }
  }

  private trySpawnBlob(): void {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)] as ColorId;
    let x: number, y: number;
    let attempts = 0;
    do {
      x = 80 + Math.random() * (GAME_WIDTH - 160);
      y = 120 + Math.random() * (GAME_HEIGHT * 0.5);
      attempts++;
    } while (attempts < 30 && this.blobs.some((b) => {
      if (b.dead) return false;
      const d = Math.hypot(b.position.x - x, b.position.y - y);
      return d < MIN_BLOB_DIST;
    }));
    const blob = createBlob(color, { x, y }, 0.8 + Math.random() * 0.6);
    this.blobs.push(blob);
    this.ensureBlobGraphic(blob);
  }

  private ensureBlobGraphic(blob: BlobState): void {
    if (this.blobGraphics.has(blob.id)) return;
    const g = new Graphics();
    this.boardContainer.addChild(g);
    this.blobGraphics.set(blob.id, g);
  }

  private fireOrb(): void {
    if (!this.shooter.canShoot || this.orb?.active) return;
    this.orb = createOrb(this.shooter.currentOrbColor, { ...this.shooter.position });
    launchOrb(this.orb, this.shooter.aimAngleRad);
    shuffleNextOrb(this.shooter);
    this.shooter.canShoot = false;
    this.options.onShoot?.();
  }

  private spawnExplosionParticles(x: number, y: number, color: number): void {
    const n = 14 + Math.floor(Math.random() * 8);
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 120;
      const life = 0.35 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        color,
        r: 5 + Math.random() * 10,
      });
    }
  }

  private circleCollision(
    ax: number, ay: number, ar: number,
    bx: number, by: number, br: number
  ): boolean {
    const d = Math.hypot(bx - ax, by - ay);
    return d < ar + br;
  }

  private tick(dt: number): void {
    if (this.gameOver || !this.app) return;
    const deltaSec = dt / 1000;

    updateBoard(this.boardState, deltaSec);
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.boardContainer.pivot.set(cx, cy);
    this.boardContainer.position.set(cx + this.boardState.drift.x, cy + this.boardState.drift.y);
    this.boardContainer.scale.set(this.boardState.scale);
    this.boardContainer.rotation = this.boardState.rotationRad;

    for (const blob of this.blobs) {
      if (blob.dead) continue;
      blob.jiggleOffset = jiggleOffset(this.boardState.time, blob.id);
      updateBlob(blob, deltaSec);
    }

    if (this.orb?.active) {
      updateOrb(this.orb, deltaSec);
      const ob = orbBounds(this.orb);
      for (const blob of this.blobs) {
        if (blob.dead) continue;
        const r = blobRadius(blob.mass);
        const bx = blob.position.x + blob.jiggleOffset.x;
        const by = blob.position.y + blob.jiggleOffset.y;
        if (this.circleCollision(ob.cx, ob.cy, ob.r, bx, by, r)) {
          const same = blob.color === this.orb!.color;
          addPressure(blob, same, same ? PRESSURE_SAME : PRESSURE_DIFF);
          blob.mass += 0.15;
          this.orb.active = false;
          if (same) {
            this.score += 2;
            this.options.onScore?.(this.score);
            this.options.onHitSame?.();
          } else {
            this.options.onHitWrong?.();
          }
          break;
        }
      }
      if (this.orb && isOrbOutOfBounds(this.orb, 0, GAME_HEIGHT)) {
        this.orb.active = false;
      }
      if (this.orb && !this.orb.active) {
        this.orb = null;
        this.shooter.canShoot = true;
      }
    }

    const now = performance.now();
    if (this.activeModifier && now > this.modifierEndTime) this.activeModifier = null;
    this.modifierTimer += deltaSec;
    if (this.modifierTimer >= MODIFIER_CHECK_INTERVAL && !this.activeModifier && Math.random() < MODIFIER_CHANCE) {
      this.modifierTimer = 0;
      const mods: ModifierType[] = ['unstable'];
      this.activeModifier = mods[Math.floor(Math.random() * mods.length)];
      this.modifierEndTime = now + MODIFIER_DURATION_MS;
    }

    const explodeThresholdScale = this.activeModifier === 'unstable' ? 0.6 : 1;
    let anyExploded = true;
    while (anyExploded) {
      anyExploded = false;
      for (const blob of this.blobs) {
        const threshold = explosionThreshold(blob.mass) * explodeThresholdScale;
        if (blob.dead || blob.pressure < threshold) continue;
        this.spawnExplosionParticles(blob.position.x, blob.position.y, this.palette[blob.color]);
        explode(blob, this.blobs);
        anyExploded = true;
        this.comboCount++;
        this.comboResetTimer = 0.8;
        const comboBonus = this.comboCount > 1 ? Math.min(this.comboCount * 2, 15) : 0;
        this.score += 5 + comboBonus;
        this.options.onScore?.(this.score);
        this.options.onExplosion?.(this.comboCount);
        break;
      }
    }
    this.comboResetTimer -= deltaSec;
    if (this.comboResetTimer <= 0) this.comboCount = 0;

    const shooterY = shooterLineY();
    const deathMargin = 35;
    for (const blob of this.blobs) {
      if (blob.dead) continue;
      const wy = boardToWorld(blob.position, this.boardState).y;
      const r = blobRadius(blob.mass);
      if (wy + r > shooterY - deathMargin) {
        this.gameOver = true;
        this.options.onGameOver?.(this.score);
        break;
      }
    }

    this.spawnTimer += deltaSec;
    if (this.spawnTimer >= BLOB_SPAWN_INTERVAL) {
      this.spawnTimer = 0;
      this.trySpawnBlob();
    }

    for (const p of this.particles) {
      p.x += p.vx * deltaSec;
      p.y += p.vy * deltaSec;
      p.life -= deltaSec;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    this.blobs = this.blobs.filter((b) => !b.dead);
    const aliveIds = new Set(this.blobs.map((b) => b.id));
    for (const [id, g] of this.blobGraphics) {
      if (!aliveIds.has(id)) {
        g.destroy();
        this.blobGraphics.delete(id);
      }
    }

    this.draw(deltaSec);
    this.options.onFrame?.(this.score, this.gameOver, this.comboCount);
  }

  private draw(_dt: number): void {
    const g = this.app!.renderer;
    if (!g) return;

    if (this.particleGraphic) {
      this.particleGraphic.clear();
      for (const p of this.particles) {
        const t = 1 - p.life / p.maxLife;
        const alpha = 1 - t;
        const r = p.r * (1 + t * 1.8);
        this.particleGraphic.circle(p.x, p.y, r);
        this.particleGraphic.fill({ color: p.color, alpha: alpha * 0.85 });
      }
    }

    const shooterY = shooterLineY();
    if (this.dangerLine) {
      this.dangerLine.clear();
      this.dangerLine.rect(0, shooterY - 55, GAME_WIDTH, 50);
      this.dangerLine.fill({ color: 0xff4757, alpha: 0.06 });
      this.dangerLine.rect(0, shooterY - 52, GAME_WIDTH, 2);
      this.dangerLine.fill({ color: 0xff4757, alpha: 0.25 });
    }

    for (const [id, graphic] of this.blobGraphics) {
      const blob = this.blobs.find((b) => b.id === id);
      if (!blob || blob.dead) {
        graphic.visible = false;
        continue;
      }
      graphic.visible = true;
      const r = blobRadius(blob.mass);
      const x = blob.position.x + blob.jiggleOffset.x;
      const y = blob.position.y + blob.jiggleOffset.y;
      const color = this.palette[blob.color];
      const pressureRatio = Math.min(1, blob.pressure / (2.5 + blob.mass));
      graphic.clear();
      if (pressureRatio > 0.4) {
        graphic.circle(x, y, r + 6);
        graphic.fill({ color, alpha: 0.12 * pressureRatio });
      }
      graphic.circle(x, y, r);
      graphic.fill({ color, alpha: 0.9 });
      graphic.circle(x, y, r);
      graphic.stroke({ width: pressureRatio > 0.6 ? 3 : 2, color: 0xffffff, alpha: 0.25 + pressureRatio * 0.55 });
    }

    if (this.orbGraphic) {
      if (this.orb?.active) {
        const c = this.palette[this.orb.color];
        this.orbGraphic.clear();
        this.orbGraphic.circle(this.orb.position.x, this.orb.position.y, this.orb.radius);
        this.orbGraphic.fill({ color: c, alpha: 1 });
        this.orbGraphic.circle(this.orb.position.x, this.orb.position.y, this.orb.radius);
        this.orbGraphic.stroke({ width: 2, color: 0xffffff, alpha: 0.6 });
      } else {
        this.orbGraphic.clear();
      }
    }

    if (this.aimLine && this.shooter.canShoot && !this.orb?.active) {
      const len = 72;
      const sx = this.shooter.position.x + Math.sin(this.shooter.aimAngleRad) * len;
      const sy = this.shooter.position.y - Math.cos(this.shooter.aimAngleRad) * len;
      this.aimLine.clear();
      this.aimLine.moveTo(this.shooter.position.x, this.shooter.position.y);
      this.aimLine.lineTo(sx, sy);
      this.aimLine.stroke({ width: 3, color: 0xffffff, alpha: 0.7 });
    } else if (this.aimLine) {
      this.aimLine.clear();
    }

    this.drawShooter();
  }

  private drawShooter(): void {
    if (!this.shooterGraphic) return;
    this.shooterGraphic.clear();
    const c = this.palette[this.shooter.currentOrbColor];
    this.shooterGraphic.circle(this.shooter.position.x, this.shooter.position.y, 24);
    this.shooterGraphic.fill({ color: 0x14141a, alpha: 1 });
    this.shooterGraphic.circle(this.shooter.position.x, this.shooter.position.y, 24);
    this.shooterGraphic.stroke({ width: 2.5, color: c, alpha: 1 });
    this.shooterGraphic.circle(this.shooter.position.x, this.shooter.position.y, 15);
    this.shooterGraphic.fill({ color: c, alpha: 1 });
    if (this.shooter.canShoot && !this.orb?.active) {
      const next = this.palette[this.shooter.nextOrbColor];
      this.shooterGraphic.circle(this.shooter.position.x - 32, this.shooter.position.y, 10);
      this.shooterGraphic.fill({ color: next, alpha: 0.85 });
      this.shooterGraphic.circle(this.shooter.position.x - 32, this.shooter.position.y, 10);
      this.shooterGraphic.stroke({ width: 1.5, color: 0xffffff, alpha: 0.4 });
    }
  }

  getScore(): number {
    return this.score;
  }

  getNextOrbColor(): ColorId {
    return this.shooter.nextOrbColor;
  }

  getCurrentOrbColor(): ColorId {
    return this.shooter.currentOrbColor;
  }

  isGameOver(): boolean {
    return this.gameOver;
  }

  getCombo(): number {
    return this.comboCount;
  }

  destroy(): void {
    this.app?.destroy(true, { children: true });
    this.app = null;
  }
}
