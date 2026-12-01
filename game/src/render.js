// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. A night garden: gradient sky, fixed stars, a moon,
// grass and flowers at the bottom, glowing pollen orbs, spiky thorn-spores, a
// golden moonbloom, and the moth itself with flapping wings.
import { BLOOM, COLOR_HEX, COMBO_MAX, FIELD, FONT, MAX_LIVES, PALETTE } from './config.js';
import { KIND_EMBER, KIND_THORN } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const popups = [];

  // The night sky never changes: one seeded scatter of stars and flowers.
  const skyRandom = createRandom(20261201);
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: skyRandom() * FIELD.width,
      y: skyRandom() * FIELD.groundY * 0.8,
      r: 0.6 + skyRandom() * 1.6,
      tw: skyRandom() * Math.PI * 2,
    });
  }
  const flowers = [];
  for (let i = 0; i < 26; i += 1) {
    flowers.push({
      x: skyRandom() * FIELD.width,
      y: FIELD.groundY + 14 + skyRandom() * (FIELD.height - FIELD.groundY - 26),
      r: 3 + skyRandom() * 4,
      hue: skyRandom(),
    });
  }

  let skyGradient = null;
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    skyGradient = null;
  }
  resize();
  window.addEventListener('resize', resize);

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold = false) {
    if (!fonts.has(size * 2 + (bold ? 1 : 0))) {
      fonts.set(size * 2 + (bold ? 1 : 0), `${bold ? '700 ' : ''}${size}px ${FONT}`);
    }
    context.font = fonts.get(size * 2 + (bold ? 1 : 0));
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(now) {
    if (!skyGradient) {
      skyGradient = context.createLinearGradient(0, 0, 0, FIELD.height);
      skyGradient.addColorStop(0, PALETTE.skyTop);
      skyGradient.addColorStop(0.55, PALETTE.skyMid);
      skyGradient.addColorStop(0.85, PALETTE.skyLow);
      skyGradient.addColorStop(1, PALETTE.ground);
    }
    context.fillStyle = skyGradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(now / 900 + s.tw));
      context.globalAlpha = a;
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // Moon, top right.
    context.fillStyle = '#f7f0d0';
    context.beginPath();
    context.arc(1120, 96, 44, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyMid;
    context.beginPath();
    context.arc(1104, 86, 38, 0, Math.PI * 2);
    context.fill();
    // Grass and flowers.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, 4);
    for (const f of flowers) {
      context.fillStyle = f.hue > 0.5 ? PALETTE.flower : '#8fb8ff';
      context.beginPath();
      context.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.arc(f.x, f.y, f.r * 0.4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawOrb(item, now) {
    const color = COLOR_HEX[item.color] || COLOR_HEX.amber;
    const pulse = 1 + 0.12 * Math.sin(now / 180 + item.phase);
    const r = item.radius * pulse;
    context.save();
    context.shadowColor = color;
    context.shadowBlur = 18;
    context.fillStyle = color;
    context.beginPath();
    context.arc(item.x, item.y, r, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = 'rgba(255,255,255,0.85)';
    context.beginPath();
    context.arc(item.x - r * 0.3, item.y - r * 0.3, r * 0.35, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (item.kind === KIND_EMBER) {
      context.strokeStyle = '#fff2c8';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(item.x, item.y, r + 5 + 2 * Math.sin(now / 120), 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawThorn(item, now) {
    const spikes = 8;
    context.save();
    context.translate(item.x, item.y);
    context.rotate(now / 900 + item.phase);
    context.fillStyle = COLOR_HEX.thorn;
    context.beginPath();
    for (let i = 0; i < spikes * 2; i += 1) {
      const angle = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? item.radius + 7 : item.radius - 2;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.fillStyle = '#7d1f24';
    context.beginPath();
    context.arc(0, 0, item.radius - 6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawBloom(bloom, now) {
    const pulse = 1 + 0.1 * Math.sin(now / 200);
    context.save();
    context.translate(bloom.x, bloom.y);
    context.scale(pulse, pulse);
    context.shadowColor = COLOR_HEX.bloom;
    context.shadowBlur = 26;
    context.fillStyle = '#ffd76a';
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.ellipse(Math.cos(angle) * 22, Math.sin(angle) * 22, 15, 9, angle, 0, Math.PI * 2);
      context.fill();
    }
    context.shadowBlur = 0;
    context.fillStyle = '#fff6d8';
    context.beginPath();
    context.arc(0, 0, 13, 0, Math.PI * 2);
    context.fill();
    context.restore();
    text('MOONBLOOM  +200', bloom.x, bloom.y - BLOOM.radius - 12, 17, COLOR_HEX.bloom, 'center', true);
  }

  function drawMoth(moth, now) {
    const blink = moth.invulnerable > 0 && Math.floor(now / 110) % 2 === 0;
    if (blink) return;
    const flap = Math.sin(moth.wing);
    const tilt = Math.max(-0.4, Math.min(0.4, moth.vx / 900));
    context.save();
    context.translate(moth.x, moth.y);
    context.rotate(tilt);
    context.shadowColor = PALETTE.mothWing;
    context.shadowBlur = 16;
    // Wings: two ellipses that flap.
    context.fillStyle = PALETTE.mothWing;
    for (const side of [-1, 1]) {
      context.save();
      context.translate(side * 10, -2);
      context.rotate(side * (0.5 + flap * 0.45));
      context.beginPath();
      context.ellipse(side * 10, -8, 17, 11, side * 0.5, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    context.shadowBlur = 0;
    // Wing tips.
    context.fillStyle = PALETTE.mothWingEdge;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.arc(side * 24, -14 - flap * 3, 4.5, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.mothBody;
    context.beginPath();
    context.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#3a2f1d';
    context.beginPath();
    context.arc(0, -13, 5.5, 0, Math.PI * 2);
    context.fill();
    // Antennae.
    context.strokeStyle = PALETTE.mothBody;
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(-3, -16);
    context.quadraticCurveTo(-10, -26, -13, -30);
    context.moveTo(3, -16);
    context.quadraticCurveTo(10, -26, 13, -30);
    context.stroke();
    context.restore();
  }

  function drawHeart(x, y, size, filled) {
    context.save();
    context.translate(x, y);
    context.scale(size / 16, size / 16);
    context.beginPath();
    context.moveTo(0, 5);
    context.bezierCurveTo(-9, -3, -6, -11, 0, -5);
    context.bezierCurveTo(6, -11, 9, -3, 0, 5);
    context.closePath();
    context.fillStyle = filled ? '#ff6b81' : 'rgba(255,255,255,0.18)';
    context.fill();
    context.restore();
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    // Lives, top left.
    text('LIVES', 24, 18, 15, PALETTE.muted, 'left', true);
    for (let i = 0; i < MAX_LIVES; i += 1) {
      drawHeart(40 + i * 30, 52, 15, i < state.lives);
    }
    // Score, top centre.
    text(`SCORE  ${state.score}`, FIELD.width / 2, 12, 34, PALETTE.text, 'center', true);
    if (state.multiplier > 1) {
      const color = COLOR_HEX[state.comboColor] || PALETTE.gold;
      text(`COMBO x${state.multiplier}  ·  ${state.combo} in a row`, FIELD.width / 2, 52, 19, color, 'center', true);
      // Combo bar: fills toward the next multiplier.
      const w = 180;
      const frac = Math.min(1, state.combo / COMBO_MAX);
      context.fillStyle = 'rgba(255,255,255,0.16)';
      context.fillRect(FIELD.width / 2 - w / 2, 78, w, 6);
      context.fillStyle = color;
      context.fillRect(FIELD.width / 2 - w / 2, 78, w * frac, 6);
    } else if (state.comboColor) {
      text('catch the same colour to build a combo', FIELD.width / 2, 52, 16, PALETTE.muted, 'center');
    }
    // Wave, top right.
    text(`WAVE ${state.wave}`, FIELD.width - 24, 18, 24, PALETTE.text, 'right', true);
    text(`BEST ${Math.max(best, state.score)}`, FIELD.width - 24, 48, 16, PALETTE.muted, 'right');
    // Wave banner.
    if (state.waveBanner > 0) {
      context.globalAlpha = Math.min(1, state.waveBanner);
      text(`WAVE ${state.wave}`, FIELD.width / 2, 250, 54, PALETTE.gold, 'center', true);
      text(`+${100 * state.wave} wave bonus`, FIELD.width / 2, 312, 22, PALETTE.text, 'center');
      context.globalAlpha = 1;
    }
  }

  function drawPopups(dt) {
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      p.t -= dt;
      p.y -= 34 * dt;
      if (p.t <= 0) {
        popups.splice(i, 1);
        continue;
      }
      context.globalAlpha = Math.min(1, p.t / 0.4);
      text(p.label, p.x, p.y, 20, p.color, 'center', true);
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 13, 30, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.gold, 'center', true);
  }

  const TITLE_LINES = [
    'You are a star-moth in a night garden.',
    'Catch pollen of the SAME colour in a row to raise your combo — up to x8.',
    'A different colour resets it. Ember orbs are worth 50, but they fall beside thorns.',
    'Thorns cost a life. The moonbloom clears every thorn — and grants a life.',
    'Steer with WASD / arrow keys, or hold the mouse button to fly toward it.',
    'P pauses · M mutes',
  ];
  const PAUSED_LINES = ['The moth waits in the dark.', 'The pollen will keep falling when you return.'];

  /** Paint one frame: the garden, the things in it, the HUD, popups, then a
   *  panel for the screen the game is on. `now` is milliseconds. */
  function draw(state, screen, best, now, dt) {
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.skyTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(now);
    if (state.bloom.active) drawBloom(state.bloom, now);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_THORN) drawThorn(item, now);
      else drawOrb(item, now);
    }
    drawMoth(state.moth, now);
    drawHud(state, best);
    drawPopups(dt);
    if (screen === SCREEN_TITLE) {
      drawPanel('MOTHLIGHT', TITLE_LINES, 'Press Space or click to play');
      text(`BEST  ${best}`, FIELD.width / 2, FIELD.height / 2 + 248, 20, PALETTE.muted, 'center');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', PAUSED_LINES, 'Press P or click to keep flying');
    } else if (screen === SCREEN_OVER) {
      drawPanel('GAME OVER', [
        `FINAL SCORE  ${state.score}`,
        `BEST  ${best}`,
        `Pollen caught: ${state.caught}   ·   Best chain: ${state.bestChain}   ·   Embers: ${state.embers}`,
        `You reached wave ${state.wave}. The garden keeps its light for next time.`,
      ], 'Press Space or click to fly again');
    }
  }

  return {
    draw,
    /** A floating score label at field coordinates. */
    popup(x, y, label, color) {
      popups.push({ x, y, label, color, t: 1 });
      if (popups.length > 12) popups.shift();
    },
    /** Convert canvas CSS pixels to field coordinates (for mouse steering). */
    toField(cssX, cssY) {
      return { x: (cssX - view.x / (window.devicePixelRatio || 1)) / view.scale, y: (cssY - view.y / (window.devicePixelRatio || 1)) / view.scale };
    },
    get view() {
      return view;
    },
  };
}
