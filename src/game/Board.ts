import type { Vec2 } from './types';
import {
  BOARD_ROTATION_AMPLITUDE_DEG,
  BOARD_PULSE_AMPLITUDE,
  BOARD_DRIFT_AMPLITUDE,
  JIGGLE_AMPLITUDE,
} from './types';
import { GAME_WIDTH, GAME_HEIGHT } from './constants';

export interface BoardState {
  rotationRad: number;
  scale: number;
  drift: Vec2;
  time: number;
}

const ROT_PERIOD = 6;
const PULSE_PERIOD = 3;
const DRIFT_PERIOD = 8;

export function createBoard(): BoardState {
  return {
    rotationRad: 0,
    scale: 1,
    drift: { x: 0, y: 0 },
    time: 0,
  };
}

export function updateBoard(board: BoardState, dt: number): void {
  board.time += dt;
  const rotAmp = (BOARD_ROTATION_AMPLITUDE_DEG * Math.PI) / 180;
  board.rotationRad = Math.sin((board.time / ROT_PERIOD) * Math.PI * 2) * rotAmp;
  board.scale = 1 + Math.sin((board.time / PULSE_PERIOD) * Math.PI * 2) * BOARD_PULSE_AMPLITUDE;
  board.drift.x = Math.sin((board.time / DRIFT_PERIOD) * Math.PI * 2) * BOARD_DRIFT_AMPLITUDE;
  board.drift.y = Math.sin((board.time / DRIFT_PERIOD) * Math.PI * 2 + 0.5) * (BOARD_DRIFT_AMPLITUDE * 0.5);
}

export function boardCenter(): Vec2 {
  return { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 };
}

export function worldToBoard(
  world: Vec2,
  board: BoardState
): Vec2 {
  const c = boardCenter();
  const dx = world.x - c.x;
  const dy = world.y - c.y;
  const cos = Math.cos(-board.rotationRad);
  const sin = Math.sin(-board.rotationRad);
  const rx = (dx * cos - dy * sin) / board.scale - board.drift.x;
  const ry = (dx * sin + dy * cos) / board.scale - board.drift.y;
  return { x: c.x + rx, y: c.y + ry };
}

/** Converts board (container local) position to world/game position. Matches Pixi container transform. */
export function boardToWorld(
  boardPos: Vec2,
  board: BoardState
): Vec2 {
  const c = boardCenter();
  const dx = boardPos.x - c.x;
  const dy = boardPos.y - c.y;
  const cos = Math.cos(board.rotationRad);
  const sin = Math.sin(board.rotationRad);
  const rx = (dx * cos - dy * sin) * board.scale;
  const ry = (dx * sin + dy * cos) * board.scale;
  return { x: c.x + board.drift.x + rx, y: c.y + board.drift.y + ry };
}

export function jiggleOffset(time: number, blobId: number): Vec2 {
  const phase = blobId * 0.7 + time * 4;
  return {
    x: Math.sin(phase) * JIGGLE_AMPLITUDE,
    y: Math.cos(phase * 1.3) * JIGGLE_AMPLITUDE,
  };
}
