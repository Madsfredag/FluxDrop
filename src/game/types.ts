export type ColorId = 0 | 1 | 2 | 3 | 4;

export const COLORS: ColorId[] = [0, 1, 2, 3, 4];

export const COLOR_NAMES: Record<ColorId, string> = {
  0: 'red',
  1: 'blue',
  2: 'green',
  3: 'yellow',
  4: 'magenta',
};

/** Hex colors for each ColorId (default palette) */
export const PALETTE_DEFAULT: Record<ColorId, number> = {
  0: 0xff4757, // red
  1: 0x5352ed, // blue
  2: 0x2ed573, // green
  3: 0xffeaa7, // yellow
  4: 0xfd79a8, // magenta
};

export interface Vec2 {
  x: number;
  y: number;
}

export type ModifierType = 'magnet' | 'phase' | 'echo' | 'unstable' | null;

/** Same-color hit: enough to pop in one shot for normal blobs */
export const PRESSURE_SAME = 2.6;
export const PRESSURE_DIFF = 0.25;
export const PRESSURE_DECAY_PER_SEC = 0.2;
/** Low threshold so one same-color hit = explode (threshold ~2.0–2.5 for typical mass) */
export const EXPLODE_THRESHOLD_BASE = 1.8;
export const EXPLODE_THRESHOLD_PER_MASS = 0.35;
export const BLOB_RADIUS_BASE = 18;
export const BLOB_RADIUS_PER_MASS = 2;
export const ORB_RADIUS = 10;
export const ORB_SPEED = 520;
export const SHOOTER_LINE_RATIO = 0.88;
export const BOARD_ROTATION_AMPLITUDE_DEG = 2.5;
export const BOARD_PULSE_AMPLITUDE = 0.02;
export const BOARD_DRIFT_AMPLITUDE = 8;
export const JIGGLE_AMPLITUDE = 2;
