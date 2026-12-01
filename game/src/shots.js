// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by
// a simple autopilot (fly toward the nearest pollen orb that no thorn guards,
// keep clear of thorns), so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_THORN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 58;
const END_LIMIT_SECONDS = 600;

/**
 * How far the autopilot looks ahead, in seconds: the play and wave scenes'
 * pilot keeps clear of thorns; the end scene's looks only a moment ahead and
 * chases every orb, so it is caught out once the thorns thicken, as a hurried
 * player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;

function nearestThorn(state, x, y, radius) {
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind !== KIND_THORN) continue;
    const dx = item.x - x;
    const dy = item.y - y;
    if (dx * dx + dy * dy < radius * radius) return item;
  }
  return null;
}

function segClear(state, x0, y0, x1, y1, clearance) {
  // True when no thorn comes within `clearance` of the segment (x0,y0)-(x1,y1).
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind !== KIND_THORN) continue;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((item.x - x0) * dx + (item.y - y0) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = x0 + t * dx;
    const py = y0 + t * dy;
    const ddx = item.x - px;
    const ddy = item.y - py;
    if (ddx * ddx + ddy * ddy < clearance * clearance) return false;
  }
  return true;
}

/** Steer toward the nearest safe orb — preferring the combo colour, so chains
 *  build — and veer away from any thorn too close. Reckless (the end scene)
 *  chases the nearest orb and ignores every thorn, as a hurried player does. */
function autopilot(state, horizon, reckless = false) {
  const moth = state.moth;
  let target = null;
  let targetDist = Infinity;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind === KIND_THORN) continue;
    // Embers and orbs guarded by a thorn are not worth the risk at short range,
    // and neither is an orb whose flight path crosses a thorn.
    if (!reckless && nearestThorn(state, item.x, item.y, 90)) continue;
    if (!reckless && !segClear(state, moth.x, moth.y, item.x, item.y, 70)) continue;
    const dx = item.x - moth.x;
    const dy = item.y - moth.y;
    let d = dx * dx + dy * dy;
    // Chasing the combo colour is worth going a little further for.
    if (state.comboColor && item.color === state.comboColor) d *= 0.45;
    if (d < targetDist) {
      targetDist = d;
      target = item;
    }
  }
  let tx;
  let ty;
  if (target) {
    tx = target.x;
    ty = target.y;
  } else {
    tx = FIELD.width / 2;
    ty = FIELD.height * 0.5;
  }
  // Dodge: a thorn within the horizon's reach pushes the moth sideways.
  const threat = reckless ? null : nearestThorn(state, moth.x, moth.y, 150 + horizon * 180);
  if (threat) {
    const away = moth.x < threat.x ? -1 : 1;
    tx = moth.x + away * 260;
    ty = moth.y - 120;
  }
  const dx = tx - moth.x;
  const dy = ty - moth.y;
  const len = Math.hypot(dx, dy) || 1;
  const dead = 14;
  return {
    x: Math.abs(dx) < dead ? 0 : dx / len,
    y: Math.abs(dy) < dead ? 0 : dy / len,
  };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const reckless = name === 'end';
  for (let index = 0; index < seconds / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon, reckless), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
