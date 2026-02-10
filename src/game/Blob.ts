import type { ColorId, Vec2 } from './types';
import {
  PRESSURE_DECAY_PER_SEC,
  EXPLODE_THRESHOLD_BASE,
  EXPLODE_THRESHOLD_PER_MASS,
  BLOB_RADIUS_BASE,
  BLOB_RADIUS_PER_MASS,
} from './types';
import { BLOB_SINK_SPEED, EXPLOSION_RADIUS, IMPULSE_FALLOFF, PRESSURE_TRANSFER } from './constants';

export interface BlobState {
  id: number;
  color: ColorId;
  pressure: number;
  mass: number;
  position: Vec2;
  velocity: Vec2;
  jiggleOffset: Vec2;
  dead: boolean;
}

let nextId = 0;

export function createBlob(
  color: ColorId,
  position: Vec2,
  mass: number = 1
): BlobState {
  return {
    id: nextId++,
    color,
    pressure: 0,
    mass,
    position: { ...position },
    velocity: { x: 0, y: 0 },
    jiggleOffset: { x: 0, y: 0 },
    dead: false,
  };
}

export function blobRadius(mass: number): number {
  return BLOB_RADIUS_BASE + BLOB_RADIUS_PER_MASS * mass;
}

export function explosionThreshold(mass: number): number {
  return EXPLODE_THRESHOLD_BASE + EXPLODE_THRESHOLD_PER_MASS * mass;
}

export function updateBlob(blob: BlobState, dt: number): void {
  if (blob.dead) return;
  blob.pressure = Math.max(0, blob.pressure - PRESSURE_DECAY_PER_SEC * dt);
  blob.position.x += blob.velocity.x * dt;
  blob.position.y += blob.velocity.y * dt + BLOB_SINK_SPEED * dt;
  const damp = 0.92;
  blob.velocity.x *= damp;
  blob.velocity.y *= damp;
}

export function addPressure(blob: BlobState, sameColor: boolean, amount: number = 1): void {
  blob.pressure += sameColor ? amount : amount * 0.3;
}

export function shouldExplode(blob: BlobState): boolean {
  return !blob.dead && blob.pressure >= explosionThreshold(blob.mass);
}

export function explode(
  blob: BlobState,
  allBlobs: BlobState[],
  explosionImpulse: number = 120
): void {
  blob.dead = true;
  const r = blobRadius(blob.mass);
  const px = blob.position.x;
  const py = blob.position.y;

  for (const other of allBlobs) {
    if (other.dead || other.id === blob.id) continue;
    const dx = other.position.x - px;
    const dy = other.position.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist < EXPLOSION_RADIUS && dist > 0) {
      const falloff = 1 - (dist / EXPLOSION_RADIUS) * IMPULSE_FALLOFF;
      const strength = (explosionImpulse * falloff) / (dist / r);
      other.velocity.x += (dx / dist) * strength;
      other.velocity.y += (dy / dist) * strength;
      other.pressure += blob.pressure * PRESSURE_TRANSFER * falloff;
    }
  }
}

export function distance(a: BlobState, b: BlobState): number {
  return Math.hypot(b.position.x - a.position.x, b.position.y - a.position.y);
}
