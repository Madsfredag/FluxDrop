export type ColorId = 0 | 1 | 2 | 3 | 4;

export const COLORS: ColorId[] = [0, 1, 2, 3, 4];

/** Vivid, distinct palette: red, blue, green, orange, cyan */
export const PALETTE_DEFAULT: Record<ColorId, number> = {
  0: 0xe74c3c, // red
  1: 0x3498db, // blue
  2: 0x2ecc71, // green
  3: 0xf39c12, // orange
  4: 0x00cec9, // cyan
};

export interface Vec2 {
  x: number;
  y: number;
}

export type ModifierType = 'unstable' | null;

export const PRESSURE_SAME = 2.6;
export const PRESSURE_DIFF = 0.25;
export const PRESSURE_DECAY_PER_SEC = 0.2;
export const EXPLODE_THRESHOLD_BASE = 1.8;
export const EXPLODE_THRESHOLD_PER_MASS = 0.35;
export const BLOB_RADIUS_BASE = 18;
export const BLOB_RADIUS_PER_MASS = 2;
export const ORB_RADIUS = 10;
export const ORB_SPEED = 520;
export const BOARD_ROTATION_AMPLITUDE_DEG = 2.5;
export const BOARD_PULSE_AMPLITUDE = 0.02;
export const BOARD_DRIFT_AMPLITUDE = 8;
export const JIGGLE_AMPLITUDE = 2;
