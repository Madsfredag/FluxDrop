import type { ColorId, Vec2 } from './types';
import { COLORS } from './types';
import { GAME_WIDTH, GAME_HEIGHT } from './constants';

const SHOOTER_Y_RATIO = 0.92;

export interface ShooterState {
  position: Vec2;
  aimAngleRad: number;
  currentOrbColor: ColorId;
  nextOrbColors: [ColorId, ColorId, ColorId];
  canShoot: boolean;
  dragStart: Vec2 | null;
}

function randomColor(): ColorId {
  return COLORS[Math.floor(Math.random() * COLORS.length)] as ColorId;
}

function fillNextQueue(): [ColorId, ColorId, ColorId] {
  return [randomColor(), randomColor(), randomColor()];
}

export function createShooter(): ShooterState {
  return {
    position: { x: GAME_WIDTH / 2, y: GAME_HEIGHT * SHOOTER_Y_RATIO },
    aimAngleRad: 0,
    currentOrbColor: randomColor(),
    nextOrbColors: fillNextQueue(),
    canShoot: true,
    dragStart: null,
  };
}

export function shuffleNextOrb(shooter: ShooterState): void {
  const [first, second, third] = shooter.nextOrbColors;
  shooter.currentOrbColor = first;
  shooter.nextOrbColors = [second, third, randomColor()];
}

export function setAimFromDrag(shooter: ShooterState, worldX: number, worldY: number): void {
  const dx = worldX - shooter.position.x;
  const dy = worldY - shooter.position.y;
  shooter.aimAngleRad = Math.atan2(dx, -dy);
  const maxAngle = (Math.PI * 0.85) / 2;
  shooter.aimAngleRad = Math.max(-maxAngle, Math.min(maxAngle, shooter.aimAngleRad));
}

export function startDrag(shooter: ShooterState, x: number, y: number): void {
  shooter.dragStart = { x, y };
}

export function endDrag(shooter: ShooterState): boolean {
  const wasDragging = shooter.dragStart !== null;
  shooter.dragStart = null;
  return wasDragging;
}

export function shooterLineY(): number {
  return GAME_HEIGHT * SHOOTER_Y_RATIO;
}
