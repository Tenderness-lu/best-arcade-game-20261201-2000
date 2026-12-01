// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and game over.
//
// ?seed=N fixes the night's pattern. ?shot=start|play|wave|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. window.MOTHLIGHT exposes the live state
// for play-tests.
import { BEST_KEY, COLOR_HEX, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_BLOOM, EVENT_CATCH, EVENT_EMBER, EVENT_HIT, EVENT_OVER, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint(now) {
    renderer.draw(world.state, scene.screen, scene.best, now, STEP);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  window.MOTHLIGHT = {
    screen: scene.screen,
    score: world.state.score,
    lives: world.state.lives,
    wave: world.state.wave,
    caught: world.state.caught,
    combo: world.state.combo,
  };
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. 3 lives. Wave 1.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function steer() {
    const keys = input.keyDirection();
    if (keys.x !== 0 || keys.y !== 0) return keys;
    if (input.pointerDown && input.pointer) {
      const target = renderer.toField(input.pointer.x, input.pointer.y);
      const dx = target.x - world.state.moth.x;
      const dy = target.y - world.state.moth.y;
      const len = Math.hypot(dx, dy);
      if (len < 12) return { x: 0, y: 0 };
      return { x: dx / len, y: dy / len };
    }
    return { x: 0, y: 0 };
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, true);
      return;
    }
    const events = world.step(STEP, steer(), false);
    const moth = world.state.moth;
    if (events & EVENT_CATCH) {
      audio.catch(world.state.multiplier);
      renderer.popup(moth.x, moth.y - 34, `+${10 * world.state.multiplier}`, COLOR_HEX[world.state.comboColor] || '#ffffff');
    }
    if (events & EVENT_EMBER) {
      audio.ember();
      renderer.popup(moth.x, moth.y - 34, `EMBER +${50 * world.state.multiplier}`, COLOR_HEX.ember);
    }
    if (events & EVENT_BLOOM) {
      audio.bloom();
      renderer.popup(moth.x, moth.y - 34, 'MOONBLOOM +200', COLOR_HEX.bloom);
      announce('Moonbloom! The thorns are gone.');
    }
    if (events & EVENT_WAVE) {
      audio.waveClear(world.state.wave);
      announce(`Wave ${world.state.wave}.`);
    }
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now, STEP);
  }

  window.MOTHLIGHT = {
    get screen() { return screen; },
    get score() { return world.state.score; },
    get lives() { return world.state.lives; },
    get wave() { return world.state.wave; },
    get caught() { return world.state.caught; },
    get combo() { return world.state.combo; },
    get muted() { return audio.muted; },
    get mothX() { return Math.round(world.state.moth.x); },
    get mothY() { return Math.round(world.state.moth.y); },
  };

  // Leaving the tab pauses a running game rather than letting thorns fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Mothlight. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
