// The game's rules and state, with no drawing and no browser in it: the moth,
// the falling pollen orbs, thorn-spores, ember orbs and the moonbloom, waves,
// the colour-chain combo, score, lives and wave. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react without
// the world knowing about screens or sound. Nothing here allocates after
// createWorld returns.
import {
  BLOOM,
  COLORS,
  COMBO_MAX,
  EMBER,
  FIELD,
  LIVES,
  MAX_LIVES,
  MOTH,
  ORB,
  THORN,
  WAVE_SECONDS,
} from './config.js';

export const KIND_ORB = 0;
export const KIND_THORN = 1;
export const KIND_EMBER = 2;

export const EVENT_CATCH = 1;
export const EVENT_EMBER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_BLOOM = 32;

const POOL_SIZE = 96;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(random) {
  const moth = {
    x: FIELD.width / 2,
    y: FIELD.height * 0.6,
    vx: 0,
    vy: 0,
    radius: MOTH.radius,
    invulnerable: 0,
    wing: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({
      active: false, kind: KIND_ORB, color: 'amber',
      x: 0, y: 0, radius: 0, speed: 0, phase: 0, baseX: 0,
    });
  }
  const bloom = { active: false, x: 0, y: 0, t: 0 };
  const state = {
    moth,
    items,
    bloom,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    combo: 0,
    comboColor: null,
    multiplier: 1,
    bestChain: 0,
    caught: 0,
    embers: 0,
    orbTimer: 0,
    thornTimer: 0,
    waveBanner: 0,
    shake: 0,
    bloomWave: 0,
  };

  function reset() {
    moth.x = FIELD.width / 2;
    moth.y = FIELD.height * 0.6;
    moth.vx = 0;
    moth.vy = 0;
    moth.invulnerable = 0;
    for (const item of items) item.active = false;
    bloom.active = false;
    state.bloomWave = 0;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.combo = 0;
    state.comboColor = null;
    state.multiplier = 1;
    state.bestChain = 0;
    state.caught = 0;
    state.embers = 0;
    state.orbTimer = 0.4;
    state.thornTimer = 1.6;
    state.waveBanner = 0;
    state.shake = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function orbInterval() {
    return Math.max(ORB.spawnMin, ORB.spawnStart * Math.pow(ORB.spawnScale, state.wave - 1));
  }

  function thornInterval() {
    return Math.max(THORN.spawnMin, THORN.spawnStart * Math.pow(THORN.spawnScale, state.wave - 1));
  }

  function spawnOrb() {
    const item = freeItem();
    if (item === null) return;
    const ember = random() < EMBER.chance;
    item.active = true;
    item.kind = ember ? KIND_EMBER : KIND_ORB;
    item.color = ember ? 'ember' : COLORS[Math.floor(random() * COLORS.length)];
    item.radius = ember ? EMBER.radius : ORB.radius;
    // Embers spawn beside a live thorn when there is one: the risk is the point.
    let x = random() * (FIELD.width - 40) + 20;
    if (ember) {
      for (let index = 0; index < items.length; index += 1) {
        const other = items[index];
        if (other.active && other.kind === KIND_THORN) {
          x = Math.min(FIELD.width - 20, Math.max(20, other.x + (random() - 0.5) * 220));
          break;
        }
      }
    }
    item.baseX = x;
    item.x = x;
    item.y = -item.radius;
    item.speed = ember
      ? EMBER.fallMin + random() * (EMBER.fallMax - EMBER.fallMin)
      : ORB.fallMin + random() * (ORB.fallMax - ORB.fallMin)
        + ORB.fallPerWave * (state.wave - 1);
    item.phase = random() * Math.PI * 2;
  }

  function spawnThorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_THORN;
    item.color = 'thorn';
    item.radius = THORN.radius;
    item.baseX = random() * (FIELD.width - 40) + 20;
    item.x = item.baseX;
    item.y = -item.radius;
    item.speed = THORN.fallMin + random() * (THORN.fallMax - THORN.fallMin)
      + THORN.fallPerWave * (state.wave - 1);
    item.phase = random() * Math.PI * 2;
  }

  function catchOrb(item) {
    if (item.kind === KIND_EMBER) {
      state.score += EMBER.points * state.multiplier;
      state.embers += 1;
      return EVENT_EMBER;
    }
    if (item.color === state.comboColor) state.combo += 1;
    else {
      state.combo = 1;
      state.comboColor = item.color;
    }
    state.multiplier = Math.min(COMBO_MAX, state.combo);
    if (state.combo > state.bestChain) state.bestChain = state.combo;
    state.score += ORB.basePoints * state.multiplier;
    state.caught += 1;
    return EVENT_CATCH;
  }

  function hitThorn() {
    state.lives -= 1;
    state.combo = 0;
    state.comboColor = null;
    state.multiplier = 1;
    moth.invulnerable = MOTH.invulnerable;
    state.shake = 0.35;
    // The impact burst scatters the thorns crowding the moth, so one hit does
    // not chain straight into the next.
    for (const item of items) {
      if (item.active && item.kind === KIND_THORN
        && dist2(moth.x, moth.y, item.x, item.y) < 160 * 160) item.active = false;
    }
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  /**
   * One fixed step. `steer` is {x, y} in [-1, 1] (keyboard, or toward the
   * pointer). With `harmless` set (the title screen's backdrop) things fall
   * but nothing is caught and nothing hurts the moth.
   */
  function step(dt, steer, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = 1 + Math.floor(state.elapsed / WAVE_SECONDS);
    if (wave !== state.wave) {
      state.wave = wave;
      state.score += 100 * wave;
      state.waveBanner = 2.5;
      events |= EVENT_WAVE;
    }
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.shake > 0) state.shake -= dt;

    // The moth: accelerate toward the steering, drag, clamp to the field.
    moth.vx += steer.x * MOTH.accel * dt;
    moth.vy += steer.y * MOTH.accel * dt;
    const drag = Math.max(0, 1 - MOTH.drag * dt);
    moth.vx *= drag;
    moth.vy *= drag;
    const speed = Math.hypot(moth.vx, moth.vy);
    if (speed > MOTH.maxSpeed) {
      moth.vx = (moth.vx / speed) * MOTH.maxSpeed;
      moth.vy = (moth.vy / speed) * MOTH.maxSpeed;
    }
    moth.x = Math.min(FIELD.width - moth.radius, Math.max(moth.radius, moth.x + moth.vx * dt));
    moth.y = Math.min(FIELD.height - moth.radius, Math.max(moth.radius, moth.y + moth.vy * dt));
    moth.wing += dt * (6 + Math.min(10, speed / 45));
    if (moth.invulnerable > 0) moth.invulnerable -= dt;

    // Moonbloom: blooms once a wave, part-way through it, then fades.
    const inWave = state.elapsed - (state.wave - 1) * WAVE_SECONDS;
    if (!bloom.active && state.wave >= 2 && state.bloomWave !== state.wave
      && inWave > BLOOM.bloomAt && inWave < BLOOM.bloomAt + 0.5) {
      bloom.active = true;
      state.bloomWave = state.wave;
      bloom.x = 160 + random() * (FIELD.width - 320);
      bloom.y = 140 + random() * (FIELD.height - 320);
      bloom.t = BLOOM.lasts;
    }
    if (bloom.active) {
      bloom.t -= dt;
      if (bloom.t <= 0) bloom.active = false;
      else if (!harmless) {
        const r = BLOOM.radius + moth.radius;
        if (dist2(moth.x, moth.y, bloom.x, bloom.y) < r * r) {
          bloom.active = false;
          for (const item of items) {
            if (item.active && item.kind === KIND_THORN) item.active = false;
          }
          state.score += BLOOM.bonus;
          if (state.lives < MAX_LIVES) state.lives += 1;
          events |= EVENT_BLOOM;
        }
      }
    }

    // Spawning.
    state.orbTimer -= dt;
    if (state.orbTimer <= 0) {
      spawnOrb();
      state.orbTimer = orbInterval();
    }
    state.thornTimer -= dt;
    if (state.thornTimer <= 0) {
      spawnThorn();
      state.thornTimer = thornInterval();
    }

    // Falling things drift, sway, and leave at the ground.
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      item.phase += dt * 2;
      if (item.kind === KIND_ORB || item.kind === KIND_EMBER) {
        item.x = item.baseX + Math.sin(item.phase) * ORB.sway * 0.4;
      } else {
        item.x = item.baseX + Math.sin(item.phase * 0.7) * THORN.drift;
      }
      if (item.y - item.radius > FIELD.height) item.active = false;
    }

    if (harmless) return events;

    // Collisions with the moth.
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      const r = item.radius + moth.radius - 8;
      if (dist2(moth.x, moth.y, item.x, item.y) >= r * r) continue;
      if (item.kind === KIND_THORN) {
        item.active = false;
        if (moth.invulnerable <= 0) {
          events |= hitThorn();
          if (events & EVENT_OVER) return events;
        }
      } else {
        item.active = false;
        events |= catchOrb(item);
      }
    }
    return events;
  }

  return { state, reset, step };
}
