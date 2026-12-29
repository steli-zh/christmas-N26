"use strict";
// Tiny 8-bit sound effects, generated in the browser. No audio files needed.
const Sound = (() => {
  const KEY = "christmas-arcade-muted";
  let ctx, muted = false, lastTap = 0, ready = null;
  try { muted = localStorage.getItem(KEY) === "1"; } catch { /* ignore */ }

  // Lets iPhones play sound even when the silent switch is on.
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* ignore */ }

  // iPhones only allow sound after a tap.
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx ||= new Audio();
    lastTap = Date.now();
    if (ctx.state !== "running") ready = ctx.resume().catch(() => {});
  }
  addEventListener("touchend", unlock, { passive: true });
  addEventListener("click", unlock, true);

  // notes: [frequency, seconds] pairs
  function play(notes, type = "square", volume = 0.05) {
    if (muted || !ctx) return;
    if (ctx.state !== "running") { // the first tap is still switching sound on
      if (ready && Date.now() - lastTap < 300) ready.then(() => { if (ctx.state === "running") play(notes, type, volume); });
      return;
    }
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

  // ---------- Background music (traditional tunes, free to use) ----------
  // Notes are "name:beats". Bass has one note per beat, starting after the pickup.
  const TUNES = {
    // Jingle Bells, for the maze
    fast: {
      beat: 0.29, pickup: 0,
      lead: "E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 " +
        "E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4",
      bass: "C C C C F C D G C C C C F C G C", perBar: 4
    },
    // We Wish You a Merry Christmas, for everything else
    calm: {
      beat: 0.42, pickup: 1,
      lead: "G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2",
      bass: "C F D G C F G C", perBar: 3
    }
  };
  const STEPS_FROM_A = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const pitch = (note) => 440 * 2 ** ((STEPS_FROM_A[note[0]] + (note[1] - 4) * 12) / 12);

  // Turns a tune into timed notes: { at, length, freq, bass }
  function score({ beat, pickup, lead, bass, perBar }) {
    const notes = [];
    let at = 0;
    for (const item of lead.split(" ")) {
      const [note, beats] = item.split(":");
      notes.push({ at: at * beat, length: beats * beat * 0.9, freq: pitch(note) });
      at += Number(beats);
    }
    bass.split(" ").forEach((note, bar) => {
      for (let i = 0; i < perBar; i++) {
        const when = pickup + bar * perBar + i;
        if (when < at) notes.push({ at: when * beat, length: beat * 0.6, freq: pitch(note + (i % 2 ? 3 : 2)) * (i % 2 ? 1 : 2), bass: true });
      }
    });
    notes.sort((a, b) => a.at - b.at);
    return { notes, length: at * beat };
  }
  let tune = null, tuneName = null, startAt = 0, index = 0, bus = null;

  function silence() { // drop notes that are already queued
    if (bus) { bus.gain.value = 0; bus.disconnect(); bus = null; }
    index = 0;
  }
  setInterval(() => {
    if (!tune || muted || !ctx || ctx.state !== "running") return;
    if (!bus) {
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      startAt = ctx.currentTime + 0.25;
    }
    if (startAt + tune.length < ctx.currentTime) { startAt = ctx.currentTime + 0.1; index = 0; }
    while (startAt + tune.notes[index].at < ctx.currentTime + 0.35) {
      const n = tune.notes[index], t = Math.max(startAt + n.at, ctx.currentTime);
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = n.bass ? "triangle" : "square";
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(n.bass ? 0.05 : 0.018, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + n.length);
      osc.connect(gain).connect(bus);
      osc.start(t);
      osc.stop(t + n.length);
      if (++index === tune.notes.length) { index = 0; startAt += tune.length; }
    }
  }, 100);
  // Go quiet when the player leaves for YouTube or locks the phone.
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) { silence(); ctx.suspend().catch(() => {}); }
    else ready = ctx.resume().catch(() => {});
  });

  return {
    music(name) { // "fast", "calm" or null
      if (name === tuneName) return;
      silence();
      tuneName = name;
      tune = name ? score(TUNES[name]) : null;
    },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      if (muted) silence();
      try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch { /* ignore */ }
    },
    tap: () => play([[440, 0.06]]),
    coin: () => play([[988, 0.08], [1319, 0.35]]),
    eat: () => play([[660, 0.04]], "square", 0.025),
    wrong: () => play([[220, 0.12], [165, 0.25]]),
    hit: () => play([[330, 0.1], [247, 0.1], [165, 0.3]], "sawtooth"),
    win: () => play([[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.35]]),
    place: () => play([[392, 0.05], [587, 0.09]]),
    bubble: () => play([[180, 0.06], [240, 0.06], [200, 0.06], [280, 0.08]], "sine", 0.12),
    chirp: () => play([[2200, 0.05], [2700, 0.05], [2400, 0.08]], "triangle", 0.06)
  };
})();
