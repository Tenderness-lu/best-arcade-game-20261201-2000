// Mothlight — tuning numbers and colours in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const MOTH = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 3.2,
  invulnerable: 1.6,
};

export const LIVES = 3;
export const MAX_LIVES = 5;

/** One wave lasts this many seconds; the wave number drives the difficulty. */
export const WAVE_SECONDS = 25;
export const MAX_WAVE = 99;

export const ORB = {
  radius: 13,
  basePoints: 10,
  fallMin: 70,
  fallMax: 130,
  fallPerWave: 9,
  sway: 34,
  spawnStart: 0.85,
  spawnMin: 0.34,
  spawnScale: 0.94,
};

/** Thorn-spores: touch one and you lose a life and your combo. */
export const THORN = {
  radius: 15,
  fallMin: 70,
  fallMax: 130,
  fallPerWave: 8,
  drift: 40,
  spawnStart: 4.0,
  spawnMin: 1.1,
  spawnScale: 0.94,
};

/** Ember orbs: rare, fast, worth 5x a pollen orb — and they spawn beside thorns. */
export const EMBER = {
  radius: 12,
  points: 50,
  fallMin: 210,
  fallMax: 260,
  chance: 0.09,
};

/** Moonbloom: a golden flower that blooms once a wave; fly through it to clear
 *  every thorn on screen and bank a bonus. */
export const BLOOM = {
  radius: 36,
  bonus: 200,
  bloomAt: 8,
  lasts: 7,
};

/** Combo: catching the same pollen colour in a row raises the multiplier,
 *  up to this; any other colour (or a thorn) resets it. */
export const COMBO_MAX = 8;

export const COLORS = ['amber', 'teal', 'violet'];
export const COLOR_HEX = {
  amber: '#ffc94d',
  teal: '#4de3c2',
  violet: '#c78bff',
  ember: '#ff7a3c',
  thorn: '#e5484d',
  bloom: '#ffe9a8',
};

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#1a2350',
  skyLow: '#2c3a6e',
  ground: '#16281c',
  grass: '#1f3a26',
  flower: '#e8a7c8',
  mothBody: '#f5e9c8',
  mothWing: '#ffe9a8',
  mothWingEdge: '#c78bff',
  panel: '#141a33',
  panelEdge: '#3a4a7a',
  text: '#f2f0e4',
  muted: '#9aa3c7',
  gold: '#ffc94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'mothlight.best';
