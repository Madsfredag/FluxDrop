import type { ColorId, Vec2 } from './types';
import { ORB_RADIUS, ORB_SPEED } from './types';
import { GAME_WIDTH, WALL_BOUNCE_DAMP } from './constants';

export interface OrbState {
  active: boolean;
  color: ColorId;
  position: Vec2;
  velocity: Vec2;
  radius: number;
}

export function createOrb(color: ColorId, startPos: Vec2): OrbState {
  return {
    active: true,
    color,
    position: { ...startPos },
    velocity: { x: 0, y: 0 },
    radius: ORB_RADIUS,
  };
}

export function launchOrb(orb: OrbState, angleRad: number): void {
  orb.velocity.x = Math.sin(angleRad) * ORB_SPEED;
  orb.velocity.y = -Math.cos(angleRad) * ORB_SPEED;
}

export function updateOrb(orb: OrbState, dt: number): void {
  if (!orb.active) return;
  orb.position.x += orb.velocity.x * dt;
  orb.position.y += orb.velocity.y * dt;
  if (orb.position.x - orb.radius < 0) {
    orb.position.x = orb.radius;
    orb.velocity.x = -orb.velocity.x * WALL_BOUNCE_DAMP;
  }
  if (orb.position.x + orb.radius > GAME_WIDTH) {
    orb.position.x = GAME_WIDTH - orb.radius;
    orb.velocity.x = -orb.velocity.x * WALL_BOUNCE_DAMP;
  }
}

export function isOrbOutOfBounds(orb: OrbState, topY: number, bottomY: number): boolean {
  return orb.position.y < topY - orb.radius * 2 || orb.position.y > bottomY + orb.radius * 2;
}

export function orbBounds(orb: OrbState): { cx: number; cy: number; r: number } {
  return { cx: orb.position.x, cy: orb.position.y, r: orb.radius };
}
