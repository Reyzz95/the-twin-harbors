// Synthesized WebAudio: soft harbour ambience, chimes for finds, a low buzz
// for mistakes and a small arpeggio when a scene is completed. No samples,
// no network — everything is oscillators and filtered noise.

let ctx = null;
let master = null;
let ambienceNodes = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() {
  return muted;
}

// Browsers only allow audio after a user gesture, so the context is created
// lazily on the first click or key press.
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, { type = "sine", at = 0, dur = 0.25, gain = 0.16, slideTo = null } = {}) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playClick() {
  tone(620, { type: "triangle", dur: 0.08, gain: 0.08 });
}

export function playFound(combo = 0) {
  // A rising two-note chime; consecutive finds climb a little higher.
  const base = 660 * Math.pow(2, Math.min(combo, 6) / 12);
  tone(base, { type: "sine", dur: 0.28, gain: 0.18 });
  tone(base * 1.5, { type: "sine", at: 0.09, dur: 0.36, gain: 0.16 });
  tone(base * 2, { type: "triangle", at: 0.18, dur: 0.3, gain: 0.07 });
}

export function playWrong() {
  tone(160, { type: "sawtooth", dur: 0.22, gain: 0.07, slideTo: 110 });
  tone(82, { type: "square", dur: 0.22, gain: 0.05, slideTo: 62 });
}

export function playHint() {
  tone(880, { type: "sine", dur: 0.5, gain: 0.1, slideTo: 1320 });
  tone(1760, { type: "sine", at: 0.12, dur: 0.4, gain: 0.05 });
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((freq, i) => {
    tone(freq, { type: "triangle", at: i * 0.13, dur: 0.55, gain: 0.16 });
    tone(freq / 2, { type: "sine", at: i * 0.13, dur: 0.55, gain: 0.07 });
  });
}

export function playLose() {
  [392, 330, 262].forEach((freq, i) =>
    tone(freq, { type: "triangle", at: i * 0.18, dur: 0.5, gain: 0.13 }));
}

// Gentle looping ambience per scene mood: filtered noise "water/wind" plus
// occasional soft bird or chime notes scheduled from the main loop.
export function startAmbience(mood) {
  if (!ensureAudio() || ambienceNodes) return;
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish, soft
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = mood === "glasshouse" ? 420 : mood === "alpine" ? 300 : 560;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.09;
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(master);
  source.start();
  lfo.start();
  ambienceNodes = { source, lfo, gain };
}

export function stopAmbience() {
  if (!ambienceNodes || !ctx) return;
  const { source, lfo, gain } = ambienceNodes;
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
  setTimeout(() => {
    try { source.stop(); lfo.stop(); } catch { /* already stopped */ }
  }, 500);
  ambienceNodes = null;
}

export function playAmbientNote(mood) {
  if (!ctx || muted) return;
  if (mood === "harbor") {
    // A distant gull: two falling chirps.
    tone(1450, { type: "sine", dur: 0.18, gain: 0.035, slideTo: 1050 });
    tone(1350, { type: "sine", at: 0.22, dur: 0.16, gain: 0.028, slideTo: 980 });
  } else if (mood === "alpine") {
    tone(1046, { type: "sine", dur: 0.7, gain: 0.03 });
    tone(1568, { type: "sine", at: 0.05, dur: 0.6, gain: 0.018 });
  } else {
    tone(2093, { type: "sine", dur: 0.35, gain: 0.022 });
    tone(2637, { type: "sine", at: 0.16, dur: 0.3, gain: 0.016 });
  }
}
