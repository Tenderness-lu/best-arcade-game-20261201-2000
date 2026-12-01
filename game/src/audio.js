// Synthesised sound: every effect is built from oscillators, no audio files.
// The context is created on the first user gesture (browsers block sound
// before that), and M toggles mute. Catch notes climb with the combo, so a
// long same-colour chain sounds like it is rising.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** A catch pluck: pitch rises a semitone per combo step. */
    catch(combo) {
      if (!ensure()) return;
      const step = Math.min(combo, 12);
      const freq = 523.25 * Math.pow(2, step / 12);
      tone(freq, 0.16, 'triangle', 0.32);
      tone(freq * 2, 0.1, 'sine', 0.12);
    },
    ember() {
      if (!ensure()) return;
      tone(784, 0.12, 'triangle', 0.3);
      tone(1175, 0.18, 'triangle', 0.28, 0.07);
      tone(1568, 0.22, 'sine', 0.2, 0.14);
    },
    hit() {
      if (!ensure()) return;
      tone(160, 0.28, 'sawtooth', 0.32, 0, 55);
      tone(90, 0.2, 'square', 0.18, 0, 45);
    },
    bloom() {
      if (!ensure()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.3, 'sine', 0.22, i * 0.07));
    },
    waveClear(wave) {
      if (!ensure()) return;
      const base = 440 * Math.pow(2, Math.min(wave - 1, 6) / 12);
      [0, 4, 7, 12].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.24, 'triangle', 0.26, i * 0.08));
    },
    gameOver() {
      if (!ensure()) return;
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.26, i * 0.16));
    },
  };
}
