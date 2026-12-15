// The Twin Harbors — a spot-the-difference game in three hand-painted
// scenes. Compare the twin pictures, click every difference on either side,
// and clear all three scenes. Keyboard, mouse and touch all work; the
// magnifier lens, hints, timer and star ratings are described in the help
// overlay (press ? or H on the title screen).

import { SCENES, DIFFICULTIES, PICTURE_W, PICTURE_H, starsFor, formatClock } from "./data.js";
import { drawScene } from "./render.js";
import {
  ensureAudio, setMuted, isMuted, playClick, playFound, playWrong,
  playHint, playWin, playLose, startAmbience, stopAmbience, playAmbientNote,
} from "./audio.js";

const W = 1280;
const H = 800;
const PANEL_Y = 92;
const PANEL_W = 612;
const PANEL_H = 560;
const PANELS = [
  { x: 20, y: PANEL_Y, w: PANEL_W, h: PANEL_H },
  { x: 648, y: PANEL_Y, w: PANEL_W, h: PANEL_H },
];

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

// ---------- persistent progress ----------

const SAVE_KEY = "twin-harbors-v1";
let save = { best: {}, stars: {}, difficulty: "relaxed", muted: false };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* private mode: play without saving */ }

function persist() {
  if (shot) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}
setMuted(!!save.muted);

// ---------- game state ----------

const state = {
  screen: "title",          // title | play
  sceneIndex: 0,
  difficulty: DIFFICULTIES[save.difficulty] ? save.difficulty : "relaxed",
  found: new Set(),
  foundAt: new Map(),       // diff id -> performance.now() for the pop ring
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  elapsed: 0,
  timeLeft: 0,
  paused: false,
  help: false,
  finished: null,           // null | "won" | "lost"
  combo: 0,
  toast: "",
  toastUntil: 0,
  wrongMarks: [],           // {panel, x, y, at}
  hintPulse: null,          // {diff, startedAt}
  lens: false,
  mouse: { x: -100, y: -100, panel: -1 },
  kb: { active: false, panel: 0, x: PICTURE_W / 2, y: PICTURE_H / 2 },
  ambientTimer: 6,
  wonScenes: new Set(),
};

let buttons = [];           // rebuilt every frame: {x,y,w,h,label,action,style}

function scene() {
  return SCENES[state.sceneIndex];
}

function remaining() {
  return scene().diffs.length - state.found.size;
}

function score() {
  const base = state.found.size * 250;
  const penalties = state.mistakes * 60 + state.hintsUsed * 100;
  const timeBonus = state.finished === "won"
    ? Math.max(0, 600 - Math.floor(state.elapsed)) : 0;
  return Math.max(0, base - penalties + timeBonus);
}

function announce(message) {
  statusEl.textContent = message;
}

function toast(message, seconds = 2.6) {
  state.toast = message;
  state.toastUntil = performance.now() + seconds * 1000;
  announce(message);
}

function startScene(index) {
  state.sceneIndex = index;
  state.screen = "play";
  state.found = new Set();
  state.foundAt = new Map();
  state.mistakes = 0;
  state.hintsUsed = 0;
  state.hintsLeft = DIFFICULTIES[state.difficulty].hints;
  state.elapsed = 0;
  state.timeLeft = DIFFICULTIES[state.difficulty].seconds;
  state.paused = false;
  state.help = false;
  state.finished = null;
  state.combo = 0;
  state.wrongMarks = [];
  state.hintPulse = null;
  state.kb = { active: false, panel: 0, x: PICTURE_W / 2, y: PICTURE_H / 2 };
  toast(`${scene().title} — find ${scene().diffs.length} differences!`, 3.2);
  stopAmbience();
  startAmbience(scene().id);
}

function finishScene(won) {
  state.finished = won ? "won" : "lost";
  state.hintPulse = null;
  if (won) {
    playWin();
    state.wonScenes.add(scene().id);
    const stars = starsFor(state.mistakes, state.hintsUsed);
    const prevBest = save.best[scene().id];
    if (!prevBest || state.elapsed < prevBest) save.best[scene().id] = Math.floor(state.elapsed);
    if (!save.stars[scene().id] || stars > save.stars[scene().id]) {
      save.stars[scene().id] = stars;
    }
    persist();
    announce(`Scene complete in ${formatClock(state.elapsed)}. ${stars} stars.`);
  } else {
    playLose();
    announce("Time is up. The remaining differences stay hidden — try again.");
  }
}

// A mark attempt at picture-space (x, y) on either panel.
function markAt(panel, x, y) {
  if (state.screen !== "play" || state.paused || state.help || state.finished) return false;
  let best = null;
  let bestDist = Infinity;
  for (const diff of scene().diffs) {
    if (state.found.has(diff.id)) continue;
    const dist = Math.hypot(diff.x - x, diff.y - y);
    if (dist <= diff.r && dist < bestDist) {
      best = diff;
      bestDist = dist;
    }
  }
  if (best) {
    state.found.add(best.id);
    state.foundAt.set(best.id, performance.now());
    state.combo += 1;
    playFound(state.combo);
    if (remaining() === 0) {
      finishScene(true);
    } else {
      toast(`Found it — ${best.label}. ${remaining()} to find.`);
    }
    return true;
  }
  // Already-found spots are forgiven; anything else is a mistake.
  const already = scene().diffs.some(
    (d) => state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (already) {
    toast("You already found that one.");
    return false;
  }
  state.mistakes += 1;
  state.combo = 0;
  state.wrongMarks.push({ panel, x, y, at: performance.now() });
  playWrong();
  const penalty = DIFFICULTIES[state.difficulty].mistakePenalty;
  if (state.difficulty === "timed") {
    state.timeLeft = Math.max(0, state.timeLeft - penalty);
    toast(`Not there — ${penalty} seconds lost. ${remaining()} to find.`);
    if (state.timeLeft <= 0) finishScene(false);
  } else {
    state.elapsed += penalty;
    toast(`Not there — +${penalty}s on the clock. ${remaining()} to find.`);
  }
  return false;
}

function useHint() {
  if (state.screen !== "play" || state.paused || state.finished) return;
  if (state.hintsLeft <= 0) {
    toast("No hints left in this scene.");
    return;
  }
  const unfound = scene().diffs.filter((d) => !state.found.has(d.id));
  if (!unfound.length) return;
  const diff = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintPulse = { diff, startedAt: performance.now() };
  playHint();
  toast(`Hint: something differs inside the pulsing ring. ${state.hintsLeft} hints left.`, 3.4);
}

function toggleMute() {
  ensureAudio();
  setMuted(!isMuted());
  save.muted = isMuted();
  persist();
  toast(isMuted() ? "Sound off." : "Sound on.");
}

function goTitle() {
  state.screen = "title";
  state.paused = false;
  state.help = false;
  state.finished = null;
  stopAmbience();
}

// ---------- drawing helpers ----------

function rr(x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function label(str, x, y, size, fill, align = "center", weight = 700,
               font = "'Trebuchet MS', 'Segoe UI', sans-serif") {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function button(x, y, w, h, text, action, style = {}) {
  buttons.push({ x, y, w, h, action });
  const hovered = state.mouse.x >= x && state.mouse.x <= x + w &&
                  state.mouse.y >= y && state.mouse.y <= y + h;
  rr(x, y, w, h, 12);
  ctx.fillStyle = style.fill || (hovered ? "#2e4a6e" : "#22385a");
  ctx.fill();
  ctx.strokeStyle = style.stroke || "rgba(160,195,230,0.55)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(text, x + w / 2, y + h / 2 + 1, style.size || 17,
        style.ink || "#eaf2fb", "center", 700);
}

function pill(x, y, w, h, fill) {
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#16263f");
  g.addColorStop(0.6, "#101d31");
  g.addColorStop(1, "#0b1524");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Faint twin rings motif behind everything.
  ctx.save();
  ctx.strokeStyle = "rgba(120,170,220,0.07)";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(430, 400, 300, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(850, 400, 300, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---------- play screen ----------

function drawMarkers(panelIndex, now) {
  const panel = PANELS[panelIndex];
  scene().diffs.forEach((diff, i) => {
    if (!state.found.has(diff.id)) return;
    const x = panel.x + diff.x;
    const y = panel.y + diff.y;
    const age = (now - (state.foundAt.get(diff.id) || 0)) / 1000;
    const pop = age < 0.45 ? 1 + Math.sin(age / 0.45 * Math.PI) * 0.35 : 1;
    const r = Math.max(24, diff.r * 0.82) * pop;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(10,25,40,0.55)";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 4.5;
    ctx.stroke();
    // Number badge so the two rings of a pair read as one find.
    ctx.beginPath();
    ctx.arc(x + r * 0.78, y - r * 0.78, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd166";
    ctx.fill();
    ctx.strokeStyle = "#8a5a10";
    ctx.lineWidth = 2;
    ctx.stroke();
    label(String(i + 1), x + r * 0.78, y - r * 0.78 + 1, 14, "#5a3a05");
    ctx.restore();
  });
  // Fading red crosses for recent mistakes on this panel.
  for (const mark of state.wrongMarks) {
    if (mark.panel !== panelIndex) continue;
    const age = (now - mark.at) / 1000;
    if (age > 0.9) continue;
    const x = panel.x + mark.x;
    const y = panel.y + mark.y;
    ctx.save();
    ctx.globalAlpha = 1 - age / 0.9;
    ctx.strokeStyle = "#ff5a5a";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 13);
    ctx.lineTo(x + 13, y + 13);
    ctx.moveTo(x + 13, y - 13);
    ctx.lineTo(x - 13, y + 13);
    ctx.stroke();
    ctx.restore();
  }
  // Hint pulse: a broad ring that breathes around the region.
  if (state.hintPulse && !state.finished) {
    const age = (now - state.hintPulse.startedAt) / 1000;
    if (age < 3.2) {
      const diff = state.hintPulse.diff;
      const x = panel.x + diff.x;
      const y = panel.y + diff.y;
      const r = 78 - Math.sin(Math.min(age / 3.2, 1) * Math.PI) * 22;
      ctx.save();
      ctx.globalAlpha = 0.85 * (1 - age / 3.6);
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = "#7bf1d3";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    } else {
      state.hintPulse = null;
    }
  }
}

function drawPanel(panelIndex, now, time) {
  const panel = PANELS[panelIndex];
  // Frame with a soft shadow.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  rr(panel.x - 5, panel.y - 5, panel.w + 10, panel.h + 10, 16);
  ctx.fillStyle = "#f4ecd9";
  ctx.fill();
  ctx.restore();
  drawScene(ctx, scene().id, panelIndex, panel.x, panel.y, panel.w, panel.h, time);
  rr(panel.x, panel.y, panel.w, panel.h, 12);
  ctx.strokeStyle = "rgba(20,35,55,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  drawMarkers(panelIndex, now);
  // Corner tag: ORIGINAL / TWIN.
  pill(panel.x + 12, panel.y + 12, 104, 28, "rgba(13,26,42,0.72)");
  label(panelIndex === 0 ? "ORIGINAL" : "THE TWIN", panel.x + 64, panel.y + 27,
        14, "#ffe9b8");
}

function drawLens(now, time) {
  if (!state.lens || state.screen !== "play" || state.finished) return;
  const panelIndex = state.mouse.panel;
  if (panelIndex < 0) return;
  const panel = PANELS[panelIndex];
  const mx = state.mouse.x;
  const my = state.mouse.y;
  const radius = 104;
  const zoom = 1.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(mx, my);
  ctx.scale(zoom, zoom);
  ctx.translate(-mx, -my);
  drawScene(ctx, scene().id, panelIndex, panel.x, panel.y, panel.w, panel.h, time);
  drawMarkers(panelIndex, now);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(mx, my, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, my, radius + 5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(20,35,55,0.8)";
  ctx.lineWidth = 3;
  ctx.stroke();
  // Handle.
  ctx.save();
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(mx + radius * 0.72, my + radius * 0.72);
  ctx.lineTo(mx + radius * 0.72 + 42, my + radius * 0.72 + 42);
  ctx.stroke();
  ctx.restore();
  // Crosshair at the lens centre.
  ctx.strokeStyle = "rgba(255,209,102,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx - 12, my);
  ctx.lineTo(mx + 12, my);
  ctx.moveTo(mx, my - 12);
  ctx.lineTo(mx, my + 12);
  ctx.stroke();
}

function drawKeyboardCursor(now) {
  if (!state.kb.active || state.screen !== "play" || state.finished) return;
  const panel = PANELS[state.kb.panel];
  const x = panel.x + state.kb.x;
  const y = panel.y + state.kb.y;
  const pulse = 26 + Math.sin(now / 220) * 3;
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(x, y, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "#7bf1d3";
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y + 10);
  ctx.stroke();
  ctx.restore();
}

function drawHud(now) {
  const sc = scene();
  label("THE TWIN HARBORS", 24, 30, 21, "#ffd166", "left", 800,
        "Georgia, 'Times New Roman', serif");
  label(sc.place, 24, 58, 16.5, "#b9cfe4", "left", 600);

  // The big remaining counter, centre stage.
  const left = remaining();
  pill(490, 12, 300, 62, left === 0 ? "#2e7a50" : "#f4ecd9");
  ctx.strokeStyle = left === 0 ? "#7bf1d3" : "#c9a24b";
  ctx.lineWidth = 3;
  rr(490, 12, 300, 62, 31);
  ctx.stroke();
  label(left === 0 ? "ALL FOUND!" : `${left} TO FIND`, 640, 38, 34,
        left === 0 ? "#eafff2" : "#17324a", "center", 800);
  label(`of ${sc.diffs.length} differences`, 640, 62, 14.5,
        left === 0 ? "#c9f0d2" : "#7a6242", "center", 600);

  // Clock, mistakes, score on the right.
  const clockText = state.difficulty === "timed"
    ? formatClock(state.timeLeft) : formatClock(state.elapsed);
  const danger = state.difficulty === "timed" && state.timeLeft <= 30 && !state.finished;
  label(clockText, 1030, 32, 30, danger ? "#ff7a6e" : "#eaf2fb", "center", 800);
  label(state.difficulty === "timed" ? "TIME LEFT" : "TIME", 1030, 58, 13, "#8fa9c4");
  label(String(state.mistakes), 1132, 32, 30, state.mistakes ? "#ffb0a0" : "#eaf2fb", "center", 800);
  label("MISTAKES", 1132, 58, 13, "#8fa9c4");
  label(String(score()), 1224, 32, 30, "#ffe9b8", "center", 800);
  label("SCORE", 1224, 58, 13, "#8fa9c4");

  // Bottom bar: found checklist dots, toast, action buttons.
  const barY = 668;
  label(`FOUND ${state.found.size}/${sc.diffs.length}`, 24, barY + 16, 15, "#8fa9c4", "left", 800);
  sc.diffs.forEach((diff, i) => {
    const x = 24 + i * 34;
    const y = barY + 48;
    ctx.beginPath();
    ctx.arc(x + 13, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = state.found.has(diff.id) ? "#ffd166" : "#22385a";
    ctx.fill();
    ctx.strokeStyle = state.found.has(diff.id) ? "#c9a24b" : "rgba(160,195,230,0.5)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    label(state.found.has(diff.id) ? "✓" : String(i + 1), x + 13, y + 1, 14,
          state.found.has(diff.id) ? "#5a3a05" : "#8fa9c4");
  });

  if (state.toast && now < state.toastUntil) {
    label(state.toast, 640, barY + 30, 18.5, "#eaf2fb", "center", 600);
  } else {
    label("Click a difference on either picture · M = magnifier · H = hint · P = pause",
          640, barY + 30, 16, "#7d97b5", "center", 600);
  }
  label("Arrows + Enter mark by keyboard · Tab switches picture",
        640, barY + 58, 14.5, "#5f7a99", "center", 600);

  const by = barY + 82;
  button(24, by, 168, 40, `Hint (${state.hintsLeft} left)`, useHint,
         { fill: state.hintsLeft ? "#1f4a44" : "#2a3444" });
  button(204, by, 168, 40, state.lens ? "Lens: ON" : "Lens: off",
         () => { state.lens = !state.lens; playClick(); },
         { fill: state.lens ? "#5a4a1f" : undefined });
  button(908, by, 168, 40, state.paused ? "Resume" : "Pause",
         () => { state.paused = !state.paused; playClick(); });
  button(1088, by, 168, 40, "Scenes", () => { playClick(); goTitle(); });
}

// ---------- title / level select ----------

function starRow(x, y, earned, size = 20) {
  for (let i = 0; i < 3; i++) {
    label(i < earned ? "★" : "☆", x + (i - 1) * (size + 6), y, size,
          i < earned ? "#ffd166" : "#5f7a99");
  }
}

function drawTitle(time) {
  drawBackground();
  // A dimmed harbor behind the masthead.
  ctx.save();
  ctx.globalAlpha = 0.32;
  drawScene(ctx, "harbor", 0, 0, -120, 1280, 1170, time);
  ctx.restore();
  const fade = ctx.createLinearGradient(0, 0, 0, H);
  fade.addColorStop(0, "rgba(11,21,36,0.25)");
  fade.addColorStop(0.45, "rgba(11,21,36,0.78)");
  fade.addColorStop(1, "rgba(11,21,36,0.94)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);

  label("THE TWIN HARBORS", W / 2, 74, 62, "#ffd166", "center", 800,
        "Georgia, 'Times New Roman', serif");
  label("A spot-the-difference voyage in three hand-painted scenes",
        W / 2, 118, 21, "#cfe0f2", "center", 600);
  label("Two pictures side by side. Twelve differences hiding in each. Click them on either side.",
        W / 2, 148, 17.5, "#8fa9c4", "center", 600);

  // Difficulty toggle.
  const diffY = 176;
  for (const [key, x] of [["relaxed", 470], ["timed", 656]]) {
    const active = state.difficulty === key;
    button(x, diffY, 170, 42, DIFFICULTIES[key].label, () => {
      state.difficulty = key;
      save.difficulty = key;
      persist();
      playClick();
    }, {
      fill: active ? "#c9a24b" : "#22385a",
      ink: active ? "#2c1f05" : "#eaf2fb",
      stroke: active ? "#ffd166" : "rgba(160,195,230,0.55)",
    });
  }

  // Scene cards with live previews of the actual paintings.
  SCENES.forEach((sc, i) => {
    const x = 40 + i * 410;
    const y = 232;
    const w = 380;
    const h = 452;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    rr(x, y, w, h, 20);
    ctx.fillStyle = "#f4ecd9";
    ctx.fill();
    ctx.restore();
    drawScene(ctx, sc.id, 0, x + 14, y + 14, w - 28, 322, time);
    rr(x + 14, y + 14, w - 28, 322, 12);
    ctx.strokeStyle = "rgba(20,35,55,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(x + 26, y + 26, 142, 30, "rgba(13,26,42,0.75)");
    label(`SCENE ${i + 1} · 12 DIFFS`, x + 97, y + 42, 13.5, "#ffe9b8");
    label(sc.short, x + w / 2, y + 362, 24, "#17324a", "center", 800,
          "Georgia, 'Times New Roman', serif");
    label(sc.blurb, x + w / 2, y + 386, 15.5, "#5d6d7c", "center", 600);
    pill(x + 26, y + 292, 104, 32, "rgba(13,26,42,0.75)");
    starRow(x + 78, y + 309, save.stars[sc.id] || 0, 19);
    if (save.best[sc.id]) {
      pill(x + w - 130, y + 292, 104, 32, "rgba(13,26,42,0.75)");
      label(`best ${formatClock(save.best[sc.id])}`, x + w - 78, y + 309, 15, "#ffe9b8");
    }
    button(x + 90, y + h - 52, w - 180, 42, state.wonScenes.has(sc.id) ? "Play again" : "Play scene",
           () => { ensureAudio(); playClick(); startScene(i); },
           { fill: "#2e7a50", ink: "#eafff2", stroke: "#7bf1d3", size: 18 });
  });

  const totalStars = SCENES.reduce((sum, sc) => sum + (save.stars[sc.id] || 0), 0);
  label(totalStars === 9
          ? "Campaign complete — nine stars. The harbors salute your eyes."
          : `Campaign stars: ${totalStars} / 9 · clear a scene with few mistakes and hints for three stars`,
        W / 2, 702, 17, "#b9cfe4", "center", 600);
  button(430, 722, 190, 44, "How to play", () => { ensureAudio(); playClick(); state.help = true; });
  button(660, 722, 190, 44, isMuted() ? "Sound: off" : "Sound: on", toggleMute);
}

// ---------- overlays ----------

function overlayPanel(w, h) {
  ctx.fillStyle = "rgba(8,16,28,0.72)";
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 30;
  rr(x, y, w, h, 24);
  ctx.fillStyle = "#f4ecd9";
  ctx.fill();
  ctx.restore();
  rr(x, y, w, h, 24);
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 3;
  ctx.stroke();
  return { x, y };
}

function drawHelp() {
  const { x, y } = overlayPanel(760, 560);
  label("How to play", W / 2, y + 52, 38, "#17324a", "center", 800,
        "Georgia, 'Times New Roman', serif");
  const lines = [
    ["Compare the twins", "Each scene shows the original picture on the left and its"],
    ["", "twin on the right. Twelve details differ between them."],
    ["Click to mark", "Click a difference on EITHER picture. A gold ring with a"],
    ["", "number appears on both sides, and the counter drops."],
    ["Mistakes cost time", "Wrong clicks add seconds (Relaxed) or steal them (Timed)."],
    ["Hints", "A hint pulses a ring around one unfound difference."],
    ["Magnifier lens", "Press M or the Lens button, then hover to zoom in."],
    ["Keyboard", "Arrow keys move the dashed ring, Tab switches picture,"],
    ["", "Enter marks, H hints, P pauses, Esc returns to scenes."],
    ["Stars", "Finish with at most one fault (mistakes + hints) for"],
    ["", "three stars; up to four faults earns two."],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 108 + i * 33;
    if (head) label(head, x + 56, ly, 18, "#8a5a10", "left", 800);
    label(body, x + 252, ly, 17.5, "#33465e", "left", 600);
  });
  button(W / 2 - 110, y + 488, 220, 48, "Back", () => { playClick(); state.help = false; },
         { fill: "#2e7a50", ink: "#eafff2", stroke: "#7bf1d3", size: 18 });
}

function drawPaused() {
  const { y } = overlayPanel(520, 340);
  label("Paused", W / 2, y + 70, 44, "#17324a", "center", 800,
        "Georgia, 'Times New Roman', serif");
  label(`${remaining()} differences still hiding in ${scene().short}.`,
        W / 2, y + 118, 18, "#5d6d7c", "center", 600);
  button(W / 2 - 130, y + 152, 260, 50, "Resume", () => { playClick(); state.paused = false; },
         { fill: "#2e7a50", ink: "#eafff2", stroke: "#7bf1d3", size: 19 });
  button(W / 2 - 130, y + 216, 260, 50, "Restart scene",
         () => { playClick(); startScene(state.sceneIndex); });
}

function drawFinished() {
  const won = state.finished === "won";
  const campaignDone = won && SCENES.every((sc) => state.wonScenes.has(sc.id));
  const { y } = overlayPanel(640, 470);
  label(won ? (campaignDone ? "Campaign complete!" : "Scene complete!") : "Time's up",
        W / 2, y + 62, 42, won ? "#2e7a50" : "#b5543c", "center", 800,
        "Georgia, 'Times New Roman', serif");
  if (won) {
    starRow(W / 2, y + 122, starsFor(state.mistakes, state.hintsUsed), 44);
    label(`${scene().title} — every difference found.`,
          W / 2, y + 166, 18, "#33465e", "center", 600);
  } else {
    label(`${remaining()} differences stayed hidden in ${scene().short}.`,
          W / 2, y + 122, 18, "#33465e", "center", 600);
    label("The rings on the pictures show the ones you caught.",
          W / 2, y + 150, 16.5, "#5d6d7c", "center", 600);
  }
  const rows = [
    ["Time", formatClock(state.elapsed)],
    ["Mistakes", String(state.mistakes)],
    ["Hints used", String(state.hintsUsed)],
    ["Score", String(score())],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 206 + i * 34;
    label(k, W / 2 - 130, ry, 18, "#7a6242", "left", 700);
    label(v, W / 2 + 130, ry, 19, "#17324a", "right", 800);
  });
  const nextIndex = (state.sceneIndex + 1) % SCENES.length;
  if (won && !campaignDone) {
    button(W / 2 - 262, y + 362, 252, 52, `Next: ${SCENES[nextIndex].short}`,
           () => { playClick(); startScene(nextIndex); },
           { fill: "#2e7a50", ink: "#eafff2", stroke: "#7bf1d3", size: 17 });
    button(W / 2 + 10, y + 362, 252, 52, "Replay scene",
           () => { playClick(); startScene(state.sceneIndex); }, { size: 17 });
  } else {
    button(W / 2 - 262, y + 362, 252, 52, won ? "Play again" : "Try again",
           () => { playClick(); startScene(state.sceneIndex); },
           { fill: "#2e7a50", ink: "#eafff2", stroke: "#7bf1d3", size: 18 });
    button(W / 2 + 10, y + 362, 252, 52, "All scenes",
           () => { playClick(); goTitle(); }, { size: 18 });
  }
}

// ---------- input ----------

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

function panelAt(x, y) {
  for (let i = 0; i < PANELS.length; i++) {
    const p = PANELS[i];
    if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return i;
  }
  return -1;
}

canvas.addEventListener("pointermove", (event) => {
  const { x, y } = toGameCoords(event);
  state.mouse.x = x;
  state.mouse.y = y;
  state.mouse.panel = panelAt(x, y);
});

canvas.addEventListener("pointerdown", (event) => {
  ensureAudio();
  const { x, y } = toGameCoords(event);
  state.mouse.x = x;
  state.mouse.y = y;
  state.mouse.panel = panelAt(x, y);
  // Buttons first (they sit above panels in overlays and the bottom bar).
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.screen !== "play" || state.help || state.paused || state.finished) return;
  const panelIndex = panelAt(x, y);
  if (panelIndex >= 0) {
    const panel = PANELS[panelIndex];
    state.kb.active = false;
    markAt(panelIndex, x - panel.x, y - panel.y);
  }
});

window.addEventListener("keydown", (event) => {
  ensureAudio();
  const key = event.key;
  if (key === "?" || (key.toLowerCase() === "h" && state.screen === "title")) {
    state.help = !state.help;
    return;
  }
  if (state.help) {
    if (key === "Escape" || key === "Enter") state.help = false;
    return;
  }
  if (state.screen === "title") {
    if (["1", "2", "3"].includes(key)) startScene(Number(key) - 1);
    return;
  }
  // Play screen keys.
  const lower = key.toLowerCase();
  if (lower === "p") { state.paused = !state.paused; return; }
  if (key === "Escape") {
    if (state.paused) state.paused = false;
    else goTitle();
    return;
  }
  if (state.paused || state.finished) {
    if (key === "Enter" && state.finished) startScene(state.sceneIndex);
    return;
  }
  if (lower === "m") { state.lens = !state.lens; return; }
  if (lower === "h") { useHint(); return; }
  if (key === "Tab") {
    event.preventDefault();
    state.kb.active = true;
    state.kb.panel = 1 - state.kb.panel;
    return;
  }
  const step = event.shiftKey ? 42 : 16;
  if (key.startsWith("Arrow")) {
    event.preventDefault();
    state.kb.active = true;
    if (key === "ArrowLeft") state.kb.x -= step;
    if (key === "ArrowRight") state.kb.x += step;
    if (key === "ArrowUp") state.kb.y -= step;
    if (key === "ArrowDown") state.kb.y += step;
    state.kb.x = Math.max(8, Math.min(PICTURE_W - 8, state.kb.x));
    state.kb.y = Math.max(8, Math.min(PICTURE_H - 8, state.kb.y));
    return;
  }
  if (key === "Enter" || key === " ") {
    event.preventDefault();
    if (state.kb.active) markAt(state.kb.panel, state.kb.x, state.kb.y);
  }
});

// ---------- screenshot presets (?shot=...) ----------

function applyShot() {
  if (!shot) return;
  const presets = {
    harbor: { scene: 0, found: [1, 4, 7, 10], elapsed: 83, mistakes: 1 },
    alpine: { scene: 1, found: [0, 3, 6, 8, 10], elapsed: 124, mistakes: 2 },
    glasshouse: { scene: 2, found: [1, 4, 5, 9], elapsed: 96, mistakes: 1, lens: true },
  };
  if (shot === "title") {
    save.stars = { harbor: 3, alpine: 2 };
    save.best = { harbor: 214, alpine: 301 };
    state.wonScenes = new Set(["harbor", "alpine"]);
    state.screen = "title";
    return;
  }
  const preset = presets[shot];
  if (!preset) return;
  startScene(preset.scene);
  preset.found.forEach((i) => {
    const diff = scene().diffs[i];
    state.found.add(diff.id);
    state.foundAt.set(diff.id, performance.now() - 5000);
  });
  state.elapsed = preset.elapsed;
  state.mistakes = preset.mistakes;
  state.hintsLeft = 2;
  const last = scene().diffs[preset.found[preset.found.length - 1]];
  toast(`Found it — ${last.label}. ${remaining()} to find.`, 60);
  if (preset.lens) {
    state.lens = true;
    state.mouse = { x: PANELS[1].x + 306, y: PANELS[1].y + 372, panel: 1 };
  }
}

// ---------- main loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const time = shot ? 1.35 : now / 1000;

  if (state.screen === "play" && !state.paused && !state.help && !state.finished && !shot) {
    state.elapsed += dt;
    if (state.difficulty === "timed") {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        finishScene(false);
      }
    }
    state.ambientTimer -= dt;
    if (state.ambientTimer <= 0) {
      state.ambientTimer = 7 + Math.random() * 9;
      playAmbientNote(scene().id);
    }
  }

  buttons = [];
  if (state.screen === "title") {
    drawTitle(time);
  } else {
    drawBackground();
    drawHud(now);
    drawPanel(0, now, time);
    drawPanel(1, now, time);
    drawKeyboardCursor(now);
    drawLens(now, time);
  }
  if (state.help) drawHelp();
  else if (state.paused && state.screen === "play") drawPaused();
  else if (state.finished && state.screen === "play") drawFinished();

  requestAnimationFrame(frame);
}

applyShot();
announce("The Twin Harbors. Choose a scene to start spotting differences.");
requestAnimationFrame(frame);

// Small hook for automated playtests; harmless in normal play.
window.__twinHarbors = {
  state,
  startScene,
  markAt,
  useHint,
  remaining,
  scenes: SCENES,
  panels: PANELS,
};
