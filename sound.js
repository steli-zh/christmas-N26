"use strict";
// Tiny 8-bit sound effects, generated in the browser. No audio files needed.
const Sound = (() => {
  const KEY = "christmas-arcade-muted";
  let ctx, muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch { /* ignore */ }

  // iPhones only allow sound after a tap.
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx ||= new Audio();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  addEventListener("touchend", unlock, { passive: true });
  addEventListener("click", unlock, true);

  // notes: [frequency, seconds] pairs
  function play(notes, type = "square", volume = 0.05) {
    if (muted || !ctx || ctx.state !== "running") return;
    let t = ctx.currentTime;
    for (const [freq, length] of notes) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + length);
      t += length * 0.85;
    }
  }
  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch { /* ignore */ }
    },
    tap: () => play([[440, 0.06]]),
    coin: () => play([[988, 0.08], [1319, 0.35]]),
    eat: () => play([[660, 0.04]], "square", 0.025),
    wrong: () => play([[220, 0.12], [165, 0.25]]),
    hit: () => play([[330, 0.1], [247, 0.1], [165, 0.3]], "sawtooth"),
    win: () => play([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.35]]),
    chirp: () => play([[2200, 0.05], [2700, 0.05], [2400, 0.08]], "triangle", 0.06)
  };
})();
