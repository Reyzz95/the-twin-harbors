// Procedural picture painting for The Twin Harbors. Each scene is drawn from
// code — gradients, shapes and little hand-placed details — twice: once as
// the original and once with the scene's alterations applied. There are no
// image assets anywhere in the game.
//
// drawScene(ctx, sceneId, variant, x, y, w, h, time)
//   variant 0 = left picture (original), 1 = right picture (altered).
//   All scene art lives in a 612x560 space and is scaled into x/y/w/h.

import { PICTURE_W, PICTURE_H } from "./data.js";

// ---------- small drawing helpers ----------

function rr(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function circ(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function poly(c, points, fill) {
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}

function line(c, x1, y1, x2, y2, stroke, width = 2) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineCap = "round";
  c.stroke();
}

function rect(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}

function vgrad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}

function text(c, str, x, y, size, fill, align = "center", weight = 700, font = "Georgia, 'Times New Roman', serif") {
  c.fillStyle = fill;
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(str, x, y);
}

// Deterministic pseudo-random from a seed, so both pictures (and every
// frame) scatter stars, ripples and leaves in exactly the same places.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function cloud(c, x, y, scale, fill, alpha = 0.9) {
  c.save();
  c.globalAlpha = alpha;
  ell(c, x, y, 42 * scale, 15 * scale, fill);
  ell(c, x - 30 * scale, y + 5 * scale, 28 * scale, 11 * scale, fill);
  ell(c, x + 32 * scale, y + 5 * scale, 30 * scale, 12 * scale, fill);
  ell(c, x + 2 * scale, y - 10 * scale, 26 * scale, 13 * scale, fill);
  c.restore();
}

function bird(c, x, y, scale, stroke, flap = 0) {
  const lift = Math.sin(flap) * 3 * scale;
  c.beginPath();
  c.moveTo(x - 13 * scale, y + lift);
  c.quadraticCurveTo(x - 5 * scale, y - 7 * scale, x, y);
  c.quadraticCurveTo(x + 5 * scale, y - 7 * scale, x + 13 * scale, y + lift);
  c.strokeStyle = stroke;
  c.lineWidth = 2.4 * scale;
  c.lineCap = "round";
  c.stroke();
}

function person(c, x, y, scale, coat, hat, skin = "#e8b48c") {
  // y is the ground line; a simple storybook figure with a hat.
  ell(c, x, y + 2, 13 * scale, 3.5 * scale, "rgba(20,30,50,0.25)");
  poly(c, [[x - 8 * scale, y], [x - 5 * scale, y - 30 * scale],
           [x + 5 * scale, y - 30 * scale], [x + 8 * scale, y]], coat);
  line(c, x - 5 * scale, y - 26 * scale, x - 13 * scale, y - 12 * scale, coat, 4.5 * scale);
  line(c, x + 5 * scale, y - 26 * scale, x + 13 * scale, y - 14 * scale, coat, 4.5 * scale);
  circ(c, x, y - 37 * scale, 7 * scale, skin);
  ell(c, x, y - 42 * scale, 10 * scale, 3 * scale, hat);
  rr(c, x - 6 * scale, y - 50 * scale, 12 * scale, 9 * scale, 3 * scale);
  c.fillStyle = hat;
  c.fill();
}

function lampPost(c, x, y, scale, lit, post = "#2c3e50") {
  line(c, x, y, x, y - 52 * scale, post, 4 * scale);
  line(c, x - 8 * scale, y, x + 8 * scale, y, post, 4 * scale);
  if (lit) {
    const g = c.createRadialGradient(x, y - 60 * scale, 2, x, y - 60 * scale, 34 * scale);
    g.addColorStop(0, "rgba(255,214,120,0.75)");
    g.addColorStop(1, "rgba(255,214,120,0)");
    c.fillStyle = g;
    circ(c, x, y - 60 * scale, 34 * scale);
    c.fill();
  }
  poly(c, [[x - 8 * scale, y - 50 * scale], [x + 8 * scale, y - 50 * scale],
           [x + 5 * scale, y - 70 * scale], [x - 5 * scale, y - 70 * scale]],
       lit ? "#ffd678" : "#9fb4c4");
  poly(c, [[x - 10 * scale, y - 70 * scale], [x + 10 * scale, y - 70 * scale],
           [x, y - 79 * scale]], post);
}

function windowPane(c, x, y, w, h, lit, frame = "#5a4632") {
  rect(c, x - 2, y - 2, w + 4, h + 4, frame);
  rect(c, x, y, w, h, lit ? "#ffd678" : "#b9d4e4");
  line(c, x + w / 2, y, x + w / 2, y + h, frame, 2);
  line(c, x, y + h / 2, x + w, y + h / 2, frame, 2);
  if (lit) {
    c.save();
    c.globalAlpha = 0.35;
    rect(c, x, y, w, h / 2, "#fff3c4");
    c.restore();
  }
}

function pineTree(c, x, y, scale, green = "#2e6b4f", snow = null) {
  rect(c, x - 3 * scale, y - 14 * scale, 6 * scale, 14 * scale, "#6b4a2f");
  const tiers = [[30, 0], [24, -26], [17, -48]];
  for (const [half, dy] of tiers) {
    poly(c, [[x - half * scale, y - 10 * scale + dy * scale],
             [x + half * scale, y - 10 * scale + dy * scale],
             [x, y - 52 * scale + dy * scale]], green);
    if (snow) {
      poly(c, [[x - half * 0.55 * scale, y - 30 * scale + dy * scale],
               [x + half * 0.55 * scale, y - 30 * scale + dy * scale],
               [x, y - 52 * scale + dy * scale]], snow);
    }
  }
}

function cat(c, x, y, scale, fur = "#3c4454", awake = false) {
  ell(c, x, y + 2, 20 * scale, 4 * scale, "rgba(10,20,30,0.25)");
  ell(c, x, y - 8 * scale, 19 * scale, 10 * scale, fur);          // curled body
  circ(c, x + 15 * scale, y - 13 * scale, 8 * scale, fur);        // head
  poly(c, [[x + 9 * scale, y - 19 * scale], [x + 12 * scale, y - 27 * scale],
           [x + 15 * scale, y - 19 * scale]], fur);               // ears
  poly(c, [[x + 16 * scale, y - 20 * scale], [x + 20 * scale, y - 27 * scale],
           [x + 22 * scale, y - 18 * scale]], fur);
  c.beginPath();                                                  // tail curl
  c.arc(x - 16 * scale, y - 6 * scale, 8 * scale, Math.PI * 0.4, Math.PI * 1.5);
  c.strokeStyle = fur;
  c.lineWidth = 4 * scale;
  c.stroke();
  if (awake) {
    circ(c, x + 18 * scale, y - 14 * scale, 1.6 * scale, "#ffd678");
  } else {
    line(c, x + 15 * scale, y - 13 * scale, x + 20 * scale, y - 13 * scale, "#141a24", 1.6 * scale);
    text(c, "z", x + 28 * scale, y - 30 * scale, 13 * scale, "rgba(255,255,255,0.75)");
    text(c, "z", x + 36 * scale, y - 42 * scale, 17 * scale, "rgba(255,255,255,0.5)");
  }
}

function barrel(c, x, y, scale, wood = "#9a6a3f") {
  ell(c, x, y + 2, 15 * scale, 4 * scale, "rgba(20,30,50,0.25)");
  rr(c, x - 13 * scale, y - 34 * scale, 26 * scale, 34 * scale, 7 * scale);
  c.fillStyle = wood;
  c.fill();
  ell(c, x, y - 34 * scale, 13 * scale, 4.5 * scale, "#b98a55");
  for (const dy of [-26, -17, -8]) {
    line(c, x - 13 * scale, y + dy * scale, x + 13 * scale, y + dy * scale, "#5d4025", 2.5 * scale);
  }
}

function crate(c, x, y, scale, fill, contents) {
  ell(c, x, y + 2, 24 * scale, 4 * scale, "rgba(20,30,50,0.25)");
  rect(c, x - 23 * scale, y - 24 * scale, 46 * scale, 24 * scale, fill);
  line(c, x - 23 * scale, y - 16 * scale, x + 23 * scale, y - 16 * scale, "rgba(0,0,0,0.25)", 2 * scale);
  line(c, x - 23 * scale, y - 8 * scale, x + 23 * scale, y - 8 * scale, "rgba(0,0,0,0.25)", 2 * scale);
  for (let i = -2; i <= 2; i++) {
    circ(c, x + i * 9 * scale, y - 27 * scale - (Math.abs(i) === 1 ? 3 * scale : 0),
         6 * scale, contents);
  }
}

function signBoard(c, x, y, w, h, board, label, ink) {
  rr(c, x - w / 2, y - h / 2, w, h, 5);
  c.fillStyle = board;
  c.fill();
  c.strokeStyle = "rgba(0,0,0,0.35)";
  c.lineWidth = 2;
  c.stroke();
  text(c, label, x, y + 1, h * 0.52, ink);
}

// ---------- Scene 1: Dawn at Gullmarket Harbor ----------

function drawHarbor(c, alt, time) {
  // Sky and sea.
  vgrad(c, 0, 0, PICTURE_W, 330, [[0, "#7fb6dd"], [0.55, "#c9e4ef"], [1, "#ffe3b3"]]);
  vgrad(c, 0, 438, PICTURE_W, 122, [[0, "#3d7ea6"], [1, "#1f4d6e"]]);

  // Sun (difference: rays vanish in the altered picture).
  const sunX = 520, sunY = 74;
  const glow = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 86);
  glow.addColorStop(0, "rgba(255,205,110,0.85)");
  glow.addColorStop(1, "rgba(255,205,110,0)");
  c.fillStyle = glow;
  circ(c, sunX, sunY, 86);
  c.fill();
  if (!alt) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      line(c, sunX + Math.cos(a) * 36, sunY + Math.sin(a) * 36,
           sunX + Math.cos(a) * 50, sunY + Math.sin(a) * 50, "#ffb454", 5);
    }
  }
  circ(c, sunX, sunY, 30, "#ffd678");
  circ(c, sunX - 8, sunY - 8, 22, "#ffe9a8");

  cloud(c, 210, 58, 0.95, "#ffffff", 0.85);
  cloud(c, 400, 92, 0.7, "#fff4e0", 0.8);
  cloud(c, 86, 104, 0.6, "#ffffff", 0.7);

  // Gulls (difference: one extra gull in the altered picture).
  const gulls = [[104, 52, 1], [182, 84, 0.8], [262, 48, 0.9], [338, 76, 0.7], [440, 44, 0.85]];
  gulls.forEach(([x, y, s], i) => bird(c, x, y, s, "#33566e", time * 2 + i * 1.7));
  if (alt) bird(c, 148, 66, 1.05, "#33566e", time * 2 + 0.6);

  // Distant headland and tiny sail.
  poly(c, [[0, 330], [90, 286], [190, 330]], "#7d9db5");
  poly(c, [[430, 330], [540, 292], [612, 330]], "#8fabbe");
  poly(c, [[566, 322], [566, 296], [584, 322]], "#ffffff");
  line(c, 566, 324, 566, 292, "#5a4632", 2);

  // Lighthouse on the left rocks (difference: lamp lit vs dark).
  poly(c, [[8, 392], [44, 356], [86, 362], [112, 392]], "#5d6d7c");
  poly(c, [[44, 362], [50, 176], [72, 176], [80, 362]], "#f4efe4");
  poly(c, [[47, 300], [49, 252], [74, 252], [77, 300]], "#d95f4b");
  poly(c, [[49, 224], [50, 192], [72, 192], [73, 224]], "#d95f4b");
  rect(c, 44, 166, 34, 12, "#33566e");
  const lampLit = !alt;
  if (lampLit) {
    const beam = c.createRadialGradient(61, 152, 4, 61, 152, 58);
    beam.addColorStop(0, "rgba(255,224,140,0.95)");
    beam.addColorStop(1, "rgba(255,224,140,0)");
    c.fillStyle = beam;
    circ(c, 61, 152, 58);
    c.fill();
    poly(c, [[68, 146], [196, 116], [196, 178], [68, 160]], "rgba(255,230,160,0.28)");
  }
  rect(c, 50, 138, 22, 28, lampLit ? "#ffe08c" : "#8aa5b5");
  line(c, 61, 138, 61, 166, "#33566e", 2);
  poly(c, [[46, 138], [76, 138], [61, 118]], "#33566e");
  circ(c, 61, 114, 4, "#33566e");
  windowPane(c, 55, 268, 12, 16, false, "#33566e");
  rect(c, 54, 330, 14, 32, "#33566e");

  // Harbour buildings row.
  const buildings = [
    { x: 118, w: 74, top: 218, wall: "#f2d5a7", roof: "#b5543c" },
    { x: 196, w: 88, top: 196, wall: "#f7ead2", roof: "#8a5a44" },
    { x: 288, w: 76, top: 226, wall: "#d9e6dd", roof: "#5d7a6a" },
    { x: 368, w: 82, top: 204, wall: "#f4cf9f", roof: "#a34a3a" },
    { x: 454, w: 70, top: 232, wall: "#e8dcc8", roof: "#6a7d8c" },
  ];
  for (const b of buildings) {
    rect(c, b.x, b.top, b.w, 392 - b.top, b.wall);
    poly(c, [[b.x - 6, b.top], [b.x + b.w + 6, b.top], [b.x + b.w / 2, b.top - 34]], b.roof);
    rect(c, b.x + b.w - 20, b.top - 30, 11, 24, "#9a7a5f"); // chimney
    ell(c, b.x + b.w - 14, b.top - 40, 7, 5, "rgba(255,255,255,0.75)");
    ell(c, b.x + b.w - 8, b.top - 52, 9, 6, "rgba(255,255,255,0.55)");
  }
  // Windows; one harbour window lights up only in the altered picture.
  const winLit = [[140, 252, 0], [158, 300, 1], [214, 238, 1], [258, 276, 0],
                  [306, 262, 0], [330, 306, 1], [472, 268, 0], [494, 312, 1]];
  for (const [x, y, lit] of winLit) windowPane(c, x, y, 16, 22, !!lit);
  windowPane(c, 384, 231, 17, 23, alt); // the differing window at (392,242)
  windowPane(c, 420, 282, 16, 22, true);
  // Doors and shop fronts.
  for (const x of [146, 226, 312, 398, 482]) {
    rr(c, x, 352, 22, 40, 8);
    c.fillStyle = "#6a4a33";
    c.fill();
    circ(c, x + 16, 374, 2.4, "#ffd678");
  }
  // The fish sign (difference: 7 becomes 9).
  signBoard(c, 252, 218, 96, 34, "#2e6b7a", alt ? "FISH · 9" : "FISH · 7", "#ffe9a8");
  signBoard(c, 486, 252, 62, 24, "#8a5a44", "CAFE", "#fff4e0");
  signBoard(c, 154, 238, 58, 22, "#5d7a6a", "NETS", "#eaf4ec");

  // Bunting strung across the street (difference: middle flag colour).
  const buntY = (x) => 128 + Math.sin((x - 120) / 380 * Math.PI) * 26;
  c.beginPath();
  for (let x = 120; x <= 500; x += 10) {
    const y = buntY(x);
    if (x === 120) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.strokeStyle = "rgba(60,50,40,0.7)";
  c.lineWidth = 2;
  c.stroke();
  const flagColors = ["#d95f4b", "#ffb454", "#4f9d8f", "#5b8dd9", "#e86a92"];
  for (let i = 0; i < 13; i++) {
    const x = 132 + i * 29;
    const y = buntY(x);
    let color = flagColors[i % flagColors.length];
    if (i === 6) color = alt ? "#7a4fd0" : "#d95f4b"; // centre flag near (306,138)
    poly(c, [[x - 9, y], [x + 9, y], [x, y + 20]], color);
  }

  // Quay.
  vgrad(c, 0, 388, PICTURE_W, 54, [[0, "#c9b18c"], [1, "#a68d64"]]);
  const cobble = rng(41);
  for (let i = 0; i < 90; i++) {
    ell(c, cobble() * PICTURE_W, 394 + cobble() * 42, 9, 3.4, "rgba(90,70,45,0.18)");
  }
  rect(c, 0, 438, PICTURE_W, 7, "#7a6242");

  // Market stalls with striped awnings.
  function stall(x, stripeA, stripeB, goods) {
    rect(c, x - 44, 356, 88, 36, "#8a6a48");
    rect(c, x - 44, 356, 88, 8, "#6f5439");
    line(c, x - 42, 392, x - 42, 318, "#5d4630", 4);
    line(c, x + 42, 392, x + 42, 318, "#5d4630", 4);
    for (let i = 0; i < 6; i++) {
      poly(c, [[x - 52 + i * 17.4, 330], [x - 35 + i * 17.4, 330],
               [x - 40 + i * 17.4, 306], [x - 57 + i * 17.4, 306]],
           i % 2 ? stripeB : stripeA);
    }
    for (let i = 0; i < 7; i++) {
      circ(c, x - 34 + i * 11, 350 - (i % 2) * 4, 6.5, goods[i % goods.length]);
    }
  }
  // Difference: the left awning swaps red/cream for teal/cream.
  stall(152, alt ? "#2e8b8b" : "#d95f4b", "#fff4e0", ["#ffb454", "#e86a3c", "#ffd678"]);
  stall(320, "#4f9d8f", "#fff4e0", ["#7fb069", "#a7c957", "#dde5b6"]);
  stall(470, "#5b8dd9", "#fff4e0", ["#cdb4db", "#ffc8dd", "#a2d2ff"]);

  // Crates, barrels (difference: one barrel vanishes), sacks and buckets.
  crate(c, 238, 424, 1, "#a97c50", "#ffb454");
  crate(c, 238, 400, 0.85, "#96703f", "#e86a3c");
  crate(c, 392, 426, 0.95, "#a97c50", "#7fb069");
  barrel(c, 86, 428, 1);
  barrel(c, 112, 432, 0.85, "#8a5f36");
  if (!alt) barrel(c, 432, 430, 1); // differing barrel near (432,416)
  barrel(c, 458, 434, 0.8, "#8a5f36");
  ell(c, 282, 424, 17, 13, "#cbb489");
  ell(c, 282, 414, 10, 7, "#bfa678");
  poly(c, [[540, 392], [556, 392], [552, 414], [544, 414]], "#5b8dd9");

  // People on the quay (difference: the fishmonger's hat colour).
  person(c, 212, 428, 0.95, "#5b8dd9", "#33566e");
  person(c, 332, 432, 1.05, "#d95f4b", alt ? "#7a4fd0" : "#f2c14e");
  person(c, 520, 430, 0.9, "#4f9d8f", "#fff4e0");
  person(c, 66, 434, 0.85, "#8a5a44", "#d95f4b");
  // A child pointing at the boats.
  person(c, 372, 434, 0.62, "#e86a92", "#ffd678");

  lampPost(c, 268, 436, 0.9, false);
  lampPost(c, 576, 436, 0.9, false);

  // The quay cat (difference: present vs slipped away).
  if (!alt) cat(c, 548, 434, 0.95, "#e08a3c");

  // Water sparkle and reflections.
  const sparkle = rng(97);
  for (let i = 0; i < 70; i++) {
    const x = sparkle() * PICTURE_W;
    const y = 452 + sparkle() * 100;
    line(c, x, y, x + 10 + sparkle() * 18, y, "rgba(200,230,245,0.35)", 2);
  }
  for (const x of [150, 320, 470]) {
    ell(c, x, 458, 46, 6, "rgba(255,180,84,0.20)");
  }

  // Little fishing boat (difference: hull repainted).
  function boat(x, y, scale, hull, sail) {
    ell(c, x, y + 26 * scale, 62 * scale, 7 * scale, "rgba(10,40,60,0.35)");
    poly(c, [[x - 56 * scale, y], [x + 56 * scale, y],
             [x + 38 * scale, y + 24 * scale], [x - 38 * scale, y + 24 * scale]], hull);
    rect(c, x - 56 * scale, y - 6 * scale, 112 * scale, 7 * scale, "#6a4a33");
    line(c, x, y - 4 * scale, x, y - 74 * scale, "#5d4630", 4 * scale);
    poly(c, [[x + 4 * scale, y - 70 * scale], [x + 4 * scale, y - 12 * scale],
             [x + 40 * scale, y - 12 * scale]], sail);
    poly(c, [[x - 4 * scale, y - 64 * scale], [x - 4 * scale, y - 12 * scale],
             [x - 32 * scale, y - 12 * scale]], "#f7ead2");
    circ(c, x - 26 * scale, y + 10 * scale, 5 * scale, "#fff4e0");
    circ(c, x + 2 * scale, y + 12 * scale, 5 * scale, "#fff4e0");
    circ(c, x + 28 * scale, y + 10 * scale, 5 * scale, "#fff4e0");
  }
  boat(128, 492, 1, alt ? "#2e8b8b" : "#d95f4b", "#fff4e0");
  boat(330, 516, 0.78, "#4f7fa8", "#ffe3b3");

  // Tall ship on the right (difference: flag pattern).
  const shipX = 502;
  ell(c, shipX, 540, 74, 8, "rgba(10,40,60,0.35)");
  poly(c, [[shipX - 64, 506], [shipX + 64, 506], [shipX + 44, 536], [shipX - 44, 536]], "#6a4a33");
  rect(c, shipX - 64, 498, 128, 9, "#54382a");
  line(c, shipX, 500, shipX, 356, "#54382a", 5);
  line(c, shipX - 42, 500, shipX - 42, 392, "#54382a", 4);
  line(c, shipX + 42, 500, shipX + 42, 392, "#54382a", 4);
  for (const [mx, top, w] of [[shipX, 368, 52], [shipX - 42, 402, 36], [shipX + 42, 402, 36]]) {
    poly(c, [[mx - w / 2, top + 52], [mx + w / 2, top + 52], [mx + w / 3, top], [mx - w / 3, top]], "#fbf3df");
    line(c, mx - w / 2, top + 52, mx + w / 2, top + 52, "#d8c9a8", 3);
  }
  // Flag at the main masthead, near (502,296) once the mast is extended.
  line(c, shipX, 356, shipX, 282, "#54382a", 4);
  if (alt) {
    poly(c, [[shipX, 282], [shipX + 34, 290], [shipX, 300]], "#7a4fd0");
    circ(c, shipX + 11, 291, 4.5, "#ffd678");
  } else {
    poly(c, [[shipX, 282], [shipX + 34, 290], [shipX, 300]], "#d95f4b");
    line(c, shipX + 2, 291, shipX + 26, 291, "#fff4e0", 3.4);
  }
  for (let i = 0; i < 5; i++) circ(c, shipX - 40 + i * 20, 520, 4.5, "#ffd678");
}

// ---------- Scene 2: Dusk at the Alpine Observatory ----------

function drawAlpine(c, alt, time) {
  vgrad(c, 0, 0, PICTURE_W, 400, [[0, "#1d2c52"], [0.55, "#3c4f7d"], [1, "#c97b63"]]);
  vgrad(c, 0, 392, PICTURE_W, 168, [[0, "#e9eef7"], [1, "#b9c9e2"]]);

  // Stars, same scatter in both pictures.
  const starRng = rng(1234);
  for (let i = 0; i < 110; i++) {
    const x = starRng() * PICTURE_W;
    const y = starRng() * 250;
    const r = 0.8 + starRng() * 1.6;
    c.save();
    c.globalAlpha = 0.35 + starRng() * 0.6;
    circ(c, x, y, r, "#ffffff");
    c.restore();
  }
  // Difference: a shooting star streaks in the altered picture.
  if (alt) {
    const grad = c.createLinearGradient(96, 84, 180, 42);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(1, "rgba(255,255,255,0.95)");
    c.strokeStyle = grad;
    c.lineWidth = 3.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(96, 84);
    c.lineTo(178, 44);
    c.stroke();
    circ(c, 180, 43, 4, "#ffffff");
  }

  // Moon (difference: crescent vs full).
  const moonX = 532, moonY = 72;
  const moonGlow = c.createRadialGradient(moonX, moonY, 6, moonX, moonY, 66);
  moonGlow.addColorStop(0, "rgba(240,244,255,0.55)");
  moonGlow.addColorStop(1, "rgba(240,244,255,0)");
  c.fillStyle = moonGlow;
  circ(c, moonX, moonY, 66);
  c.fill();
  circ(c, moonX, moonY, 27, "#f4f1de");
  circ(c, moonX - 9, moonY - 6, 5, "#ddd8c2");
  circ(c, moonX + 8, moonY + 10, 4, "#ddd8c2");
  circ(c, moonX + 12, moonY - 12, 3.2, "#e6e1cd");
  if (!alt) circ(c, moonX + 17, moonY - 8, 23, "#26365e"); // crescent shadow

  // Mountain ranges with snow caps.
  function range(points, fill, capFill) {
    poly(c, points, fill);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i];
      if (y < 250) {
        poly(c, [[x - 26, y + 34], [x + 26, y + 34], [x + 9, y + 20],
                 [x, y + 30], [x - 11, y + 18], [x, y]], capFill);
      }
    }
  }
  range([[0, 360], [86, 210], [168, 322], [252, 186], [340, 330], [428, 226], [516, 336], [612, 252], [612, 400], [0, 400]],
        "#4a5d85", "#e8eef8");
  range([[0, 400], [120, 292], [226, 392], [352, 300], [470, 396], [612, 318], [612, 430], [0, 430]],
        "#5d719c", "#f2f5fb");

  // Cable-car wire and car (difference: the car slid along the wire).
  line(c, 236, 96, 560, 196, "rgba(20,28,48,0.8)", 2.4);
  line(c, 236, 104, 560, 204, "rgba(20,28,48,0.55)", 1.8);
  rect(c, 230, 92, 10, 120, "#3a4666");
  rect(c, 554, 190, 10, 90, "#3a4666");
  const carX = alt ? 430 : 388;
  const carY = alt ? 156 : 144;
  line(c, carX, carY - 26, carX, carY - 6, "#222c44", 3.4);
  rr(c, carX - 24, carY - 6, 48, 38, 7);
  c.fillStyle = "#d95f4b";
  c.fill();
  rect(c, carX - 18, carY, 15, 15, "#cfe6f2");
  rect(c, carX + 3, carY, 15, 15, "#cfe6f2");
  rect(c, carX - 24, carY + 24, 48, 8, "#a33f2e");

  // Church with clock tower (difference: the clock's hands move).
  rect(c, 66, 300, 86, 96, "#e8dcc8");
  poly(c, [[58, 302], [160, 302], [109, 262]], "#7a4a3a");
  rect(c, 88, 196, 34, 110, "#f2e8d4");
  poly(c, [[82, 198], [128, 198], [105, 148]], "#3c5a6e");
  line(c, 105, 148, 105, 132, "#3c5a6e", 3);
  circ(c, 105, 129, 4, "#ffd678");
  circ(c, 104, 218, 17, "#fff8e6");
  c.beginPath();
  c.arc(104, 218, 17, 0, Math.PI * 2);
  c.strokeStyle = "#5a4632";
  c.lineWidth = 3;
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    circ(c, 104 + Math.cos(a) * 13, 218 + Math.sin(a) * 13, 1.8, "#5a4632");
  }
  if (alt) {
    line(c, 104, 218, 104, 206, "#333", 3);      // twelve
    line(c, 104, 218, 114, 224, "#333", 2.6);    // twenty past
  } else {
    line(c, 104, 218, 96, 210, "#333", 3);       // ten
    line(c, 104, 218, 104, 205, "#333", 2.6);    // o'clock
  }
  windowPane(c, 96, 330, 18, 30, true, "#5a4632");
  rr(c, 128, 348, 20, 48, 9);
  c.fillStyle = "#6a4a33";
  c.fill();

  // Chalets.
  function chalet(x, y, w, wall, roof) {
    rect(c, x, y, w, 396 - y, wall);
    poly(c, [[x - 12, y + 4], [x + w + 12, y + 4], [x + w / 2, y - 38]], roof);
    poly(c, [[x - 12, y + 4], [x + w + 12, y + 4], [x + w / 2, y - 38],
             [x + w / 2, y - 26], [x + w + 2, y + 4], [x - 2, y + 4]], "rgba(255,255,255,0.0)");
    rect(c, x + w - 24, y - 30, 12, 26, "#8a6a55");
    ell(c, x + w - 18, y - 40, 8, 6, "rgba(255,255,255,0.8)");
    ell(c, x + w - 10, y - 54, 11, 7, "rgba(255,255,255,0.55)");
    rect(c, x + 8, y + 34, w - 16, 7, "#6a4a33"); // balcony rail
    for (let i = 0; i < 6; i++) line(c, x + 12 + i * (w - 24) / 5, y + 34, x + 12 + i * (w - 24) / 5, y + 48, "#6a4a33", 2.4);
  }
  chalet(196, 286, 104, "#a9744f", "#6a4030");
  chalet(322, 312, 84, "#c08a5c", "#7a4a3a");
  // Chalet windows; one goes dark in the altered picture.
  windowPane(c, 212, 306, 16, 20, true);
  windowPane(c, 238, 292, 17, 21, !alt); // differing window near (246,302)
  windowPane(c, 268, 306, 16, 20, true);
  windowPane(c, 222, 356, 16, 20, false);
  windowPane(c, 262, 356, 16, 20, true);
  windowPane(c, 340, 332, 15, 19, true);
  windowPane(c, 372, 332, 15, 19, false);
  rr(c, 240, 356, 20, 40, 8);
  c.fillStyle = "#54382a";
  c.fill();

  // Observatory on its knoll (difference: dome slit opens, telescope rises).
  ell(c, 486, 402, 104, 26, "#dbe5f2");
  rect(c, 430, 300, 112, 96, "#cfd8e6");
  rect(c, 430, 300, 112, 12, "#aebbd2");
  for (let i = 0; i < 4; i++) windowPane(c, 444 + i * 26, 344, 14, 18, i % 2 === 0, "#5a6a84");
  rr(c, 474, 362, 24, 34, 10);
  c.fillStyle = "#5a6a84";
  c.fill();
  c.beginPath();
  c.arc(486, 300, 58, Math.PI, 0);
  c.closePath();
  c.fillStyle = "#8fa3c0";
  c.fill();
  c.beginPath();
  c.arc(486, 300, 58, Math.PI, 0);
  c.strokeStyle = "#6d82a3";
  c.lineWidth = 3;
  c.stroke();
  if (alt) {
    // Open slit with the telescope tube poking out.
    poly(c, [[472, 300], [500, 300], [512, 246], [488, 240]], "#1d2c52");
    c.save();
    c.translate(496, 262);
    c.rotate(-0.62);
    rr(c, -7, -58, 14, 62, 5);
    c.fillStyle = "#e8b84b";
    c.fill();
    rr(c, -9, -66, 18, 12, 4);
    c.fillStyle = "#b98a2e";
    c.fill();
    c.restore();
  } else {
    line(c, 486, 242, 486, 300, "#6d82a3", 3.4);
    line(c, 462, 254, 462, 300, "rgba(109,130,163,0.6)", 2.4);
    line(c, 510, 254, 510, 300, "rgba(109,130,163,0.6)", 2.4);
  }
  circ(c, 486, 238, 5, "#ffd678");

  // Snowy ground, path and footprints.
  poly(c, [[238, 560], [300, 408], [348, 408], [430, 560]], "#d4e0f0");
  const prints = rng(55);
  for (let i = 0; i < 16; i++) {
    ell(c, 292 + prints() * 70, 424 + i * 8.4, 4.4, 2.6, "rgba(120,145,180,0.5)", 0.4);
  }
  const drift = rng(77);
  for (let i = 0; i < 26; i++) {
    ell(c, drift() * PICTURE_W, 420 + drift() * 130, 22 + drift() * 30, 6, "rgba(255,255,255,0.55)");
  }

  // Pines; the big one loses its baubles in the altered picture.
  pineTree(c, 36, 452, 1.15, "#2c5a46", "#eef3fa");
  pineTree(c, 176, 428, 0.9, "#2c5a46", "#eef3fa");
  pineTree(c, 574, 440, 1.05, "#2c5a46", "#eef3fa");
  pineTree(c, 420, 430, 0.8, "#2c5a46", "#eef3fa");
  pineTree(c, 332, 452, 1.45, "#2e6b4f", "#f4f8fc"); // bauble pine near (332,362)
  if (!alt) {
    const baubles = [[312, 402, "#d95f4b"], [348, 398, "#ffd678"], [330, 376, "#e86a92"],
                     [318, 352, "#5b8dd9"], [346, 348, "#ffb454"], [332, 330, "#d95f4b"],
                     [306, 428, "#ffd678"], [356, 426, "#e86a92"]];
    for (const [x, y, col] of baubles) {
      circ(c, x, y, 5, col);
      circ(c, x - 1.6, y - 1.6, 1.6, "rgba(255,255,255,0.85)");
    }
    circ(c, 332, 308, 6, "#ffd678");
  }

  // Path lanterns (difference: the left one vanishes).
  if (!alt) lampPost(c, 68, 442, 0.95, true, "#2c3a55");
  lampPost(c, 214, 452, 0.9, true, "#2c3a55");
  lampPost(c, 512, 448, 0.9, true, "#2c3a55");

  // Snowman (difference: scarf colour).
  ell(c, 152, 478, 34, 9, "rgba(120,145,180,0.4)");
  circ(c, 152, 452, 27, "#ffffff");
  circ(c, 152, 412, 19, "#ffffff");
  circ(c, 152, 382, 13.5, "#ffffff");
  circ(c, 147, 379, 2, "#222c44");
  circ(c, 157, 379, 2, "#222c44");
  poly(c, [[152, 383], [172, 387], [152, 389]], "#e8863c"); // carrot
  for (const y of [406, 420, 446, 460]) circ(c, 152, y, 2.6, "#33415e");
  line(c, 136, 410, 112, 390, "#6a4a33", 3.6);
  line(c, 168, 410, 192, 394, "#6a4a33", 3.6);
  rr(c, 134, 392, 36, 10, 5);
  c.fillStyle = alt ? "#5b8dd9" : "#d95f4b";
  c.fill();
  rr(c, 160, 398, 11, 26, 4);
  c.fillStyle = alt ? "#5b8dd9" : "#d95f4b";
  c.fill();
  rr(c, 138, 360, 28, 8, 3);
  c.fillStyle = "#33415e";
  c.fill();
  rr(c, 144, 338, 17, 24, 3);
  c.fillStyle = "#33415e";
  c.fill();

  // Ski sign (difference: 3 becomes 8) with skis leaning nearby.
  rect(c, 280, 432, 7, 52, "#6a4a33");
  signBoard(c, 284, 424, 84, 28, "#2e5a7a", alt ? "SKI · 8" : "SKI · 3", "#eaf4ff");
  line(c, 240, 486, 252, 430, "#d95f4b", 4.4);
  line(c, 252, 486, 264, 430, "#e8b84b", 4.4);

  // Sled (difference: repainted) with a parcel on it.
  ell(c, 472, 492, 52, 8, "rgba(120,145,180,0.4)");
  const sledColor = alt ? "#7a4fd0" : "#c94f42";
  rr(c, 428, 462, 88, 11, 5);
  c.fillStyle = sledColor;
  c.fill();
  for (let i = 0; i < 4; i++) rect(c, 436 + i * 20, 450, 7, 14, sledColor);
  c.beginPath();
  c.moveTo(428, 486);
  c.lineTo(516, 486);
  c.quadraticCurveTo(536, 486, 534, 468);
  c.strokeStyle = "#8a6a55";
  c.lineWidth = 5;
  c.stroke();
  line(c, 444, 473, 444, 486, "#8a6a55", 4);
  line(c, 500, 473, 500, 486, "#8a6a55", 4);
  rr(c, 452, 428, 38, 26, 3);
  c.fillStyle = "#e8d9b8";
  c.fill();
  line(c, 471, 428, 471, 454, "#d95f4b", 3.4);
  line(c, 452, 441, 490, 441, "#d95f4b", 3.4);

  // Villagers.
  person(c, 96, 500, 0.95, "#7a4a6e", "#ffd678");
  person(c, 392, 512, 0.9, "#2e6b7a", "#d95f4b");
  person(c, 240, 524, 0.66, "#e86a3c", "#fff4e0");

  // Difference: a fox creeps in only in the altered picture.
  if (alt) {
    const fx = 548, fy = 502;
    ell(c, fx, fy + 4, 30, 6, "rgba(120,145,180,0.45)");
    ell(c, fx, fy - 10, 26, 13, "#e07a35");
    circ(c, fx + 24, fy - 18, 11, "#e07a35");
    poly(c, [[fx + 16, fy - 26], [fx + 19, fy - 38], [fx + 24, fy - 27]], "#e07a35");
    poly(c, [[fx + 26, fy - 27], [fx + 31, fy - 38], [fx + 33, fy - 25]], "#e07a35");
    poly(c, [[fx + 30, fy - 14], [fx + 44, fy - 9], [fx + 30, fy - 5]], "#f7ead2");
    circ(c, fx + 27, fy - 19, 2, "#222c44");
    c.beginPath();
    c.moveTo(fx - 24, fy - 14);
    c.quadraticCurveTo(fx - 48, fy - 26, fx - 44, fy - 2);
    c.quadraticCurveTo(fx - 34, fy + 6, fx - 22, fy - 2);
    c.closePath();
    c.fillStyle = "#e07a35";
    c.fill();
    ell(c, fx - 42, fy - 6, 8, 6, "#fff4e0", 0.6);
    for (const dx of [-14, 12]) line(c, fx + dx, fy, fx + dx, fy + 12, "#b85c26", 5);
  }

  // Falling snow, identical in both pictures at any given time.
  const snow = rng(2024);
  c.save();
  c.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 70; i++) {
    const x = (snow() * PICTURE_W + time * 6) % PICTURE_W;
    const y = (snow() * PICTURE_H + time * 14) % PICTURE_H;
    circ(c, x, y, 1.4 + snow() * 1.8);
    c.fill();
  }
  c.restore();
}

// ---------- Scene 3: Night in the Botanical Glasshouse ----------

function leaf(c, x, y, len, angle, fill) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  c.fillStyle = fill;
  c.fill();
  line(c, 2, 0, len - 4, 0, "rgba(10,40,25,0.35)", 2);
  c.restore();
}

function flowerHead(c, x, y, r, petal, centre) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72,
        r * 0.52, r * 0.3, petal, a);
  }
  circ(c, x, y, r * 0.42, centre);
  const dots = rng(Math.round(x + y));
  for (let i = 0; i < 7; i++) {
    circ(c, x + (dots() - 0.5) * r * 0.6, y + (dots() - 0.5) * r * 0.6, 2.2, "rgba(90,50,10,0.6)");
  }
}

function drawGlasshouse(c, alt, time) {
  vgrad(c, 0, 0, PICTURE_W, 420, [[0, "#12263f"], [0.6, "#1d3d4a"], [1, "#27503f"]]);
  vgrad(c, 0, 418, PICTURE_W, 142, [[0, "#2c5a44"], [1, "#173d2c"]]);

  // Moon through the glass (difference: crescent vs full).
  const moonX = 502, moonY = 78;
  const glow = c.createRadialGradient(moonX, moonY, 6, moonX, moonY, 72);
  glow.addColorStop(0, "rgba(235,245,225,0.5)");
  glow.addColorStop(1, "rgba(235,245,225,0)");
  c.fillStyle = glow;
  circ(c, moonX, moonY, 72);
  c.fill();
  circ(c, moonX, moonY, 26, "#eef3da");
  circ(c, moonX - 8, moonY + 7, 4.6, "#d8dec4");
  circ(c, moonX + 10, moonY - 9, 3.4, "#d8dec4");
  if (!alt) circ(c, moonX - 16, moonY - 6, 22, "#162c44");

  const starRng = rng(777);
  for (let i = 0; i < 60; i++) {
    c.save();
    c.globalAlpha = 0.3 + starRng() * 0.6;
    circ(c, starRng() * PICTURE_W, starRng() * 210, 1 + starRng() * 1.4, "#ffffff");
    c.restore();
  }

  // The glass dome: arched ribs and panes.
  c.save();
  c.beginPath();
  c.moveTo(14, 430);
  c.quadraticCurveTo(30, 120, 306, 44);
  c.quadraticCurveTo(582, 120, 598, 430);
  c.lineTo(598, 560);
  c.lineTo(14, 560);
  c.closePath();
  c.clip();
  c.fillStyle = "rgba(170,220,230,0.07)";
  c.fillRect(0, 0, PICTURE_W, PICTURE_H);
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const baseX = 14 + t * 584;
    c.beginPath();
    c.moveTo(baseX, 440);
    c.quadraticCurveTo(306 + (baseX - 306) * 0.55, 120, 306, 46);
    c.strokeStyle = "rgba(190,225,220,0.5)";
    c.lineWidth = 4;
    c.stroke();
  }
  for (const [y, inset] of [[150, 66], [240, 34], [336, 16]]) {
    c.beginPath();
    c.moveTo(inset, y + 60);
    c.quadraticCurveTo(306, y - 66, PICTURE_W - inset, y + 60);
    c.strokeStyle = "rgba(190,225,220,0.38)";
    c.lineWidth = 3.4;
    c.stroke();
  }
  // A diagonal sheen across the panes.
  poly(c, [[120, 560], [330, 60], [410, 60], [230, 560]], "rgba(220,245,255,0.055)");
  c.restore();
  c.beginPath();
  c.moveTo(14, 430);
  c.quadraticCurveTo(30, 120, 306, 44);
  c.quadraticCurveTo(582, 120, 598, 430);
  c.strokeStyle = "#9fc9bd";
  c.lineWidth = 6;
  c.stroke();
  circ(c, 306, 40, 8, "#c9a24b");
  line(c, 306, 48, 306, 30, "#c9a24b", 4);

  // Hanging vines and planters from the ribs.
  function hanging(x, topY, len) {
    line(c, x, topY, x, topY + len, "rgba(120,180,140,0.8)", 2.4);
    for (let i = 0; i < 5; i++) {
      const y = topY + 12 + i * (len / 5);
      leaf(c, x, y, 24, i % 2 ? 0.5 : Math.PI - 0.5, i % 2 ? "#3f8f5f" : "#357a50");
    }
    poly(c, [[x - 15, topY + len], [x + 15, topY + len], [x + 10, topY + len + 18],
             [x - 10, topY + len + 18]], "#b06a45");
  }
  hanging(96, 150, 66);
  hanging(206, 96, 54);
  hanging(412, 96, 60);
  hanging(528, 168, 58);

  // Fern sign (difference: 4 becomes 9).
  rect(c, 388, 196, 7, 74, "#5d4630");
  signBoard(c, 392, 184, 102, 34, "#1f4a38", alt ? "FERN · 9" : "FERN · 4", "#c9f0d2");
  signBoard(c, 150, 226, 78, 26, "#4a3626", "ORCHIDS", "#ffe9c9");

  // Butterfly (difference: wing colour).
  const bx = 150, by = 152 + Math.sin(time * 1.6) * 4;
  const wing = alt ? "#e86a3c" : "#7a6fd0";
  ell(c, bx - 15, by - 8, 16, 10, wing, -0.6);
  ell(c, bx + 15, by - 8, 16, 10, wing, 0.6);
  ell(c, bx - 12, by + 9, 12, 8, wing, 0.5);
  ell(c, bx + 12, by + 9, 12, 8, wing, -0.5);
  circ(c, bx - 17, by - 10, 3.4, "#fff4e0");
  circ(c, bx + 17, by - 10, 3.4, "#fff4e0");
  ell(c, bx, by, 4, 13, "#2c2438");
  line(c, bx, by - 12, bx - 9, by - 24, "#2c2438", 2);
  line(c, bx, by - 12, bx + 9, by - 24, "#2c2438", 2);
  // A second, identical butterfly.
  ell(c, 300, 128, 11, 7, "#e8b84b", -0.6);
  ell(c, 326, 128, 11, 7, "#e8b84b", 0.6);
  ell(c, 313, 134, 3.4, 9, "#2c2438");

  // Fireflies (difference: an extra cluster gathers top-right).
  const flies = rng(314);
  for (let i = 0; i < 26; i++) {
    const x = flies() * PICTURE_W;
    const y = 180 + flies() * 300;
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.8 + i * 1.3));
    c.save();
    c.globalAlpha = pulse;
    circ(c, x, y, 3, "#ffe98a");
    c.restore();
  }
  if (alt) {
    for (const [x, y] of [[528, 198], [548, 222], [560, 196], [536, 236], [556, 244], [520, 220]]) {
      const g = c.createRadialGradient(x, y, 1, x, y, 15);
      g.addColorStop(0, "rgba(255,233,138,0.95)");
      g.addColorStop(1, "rgba(255,233,138,0)");
      c.fillStyle = g;
      circ(c, x, y, 15);
      c.fill();
      circ(c, x, y, 3.4, "#fff6bf");
    }
  }

  // Back planting beds: layered leaves and blooms.
  const bedRng = rng(4242);
  for (let i = 0; i < 46; i++) {
    const x = bedRng() * PICTURE_W;
    const y = 392 + bedRng() * 44;
    leaf(c, x, y, 34 + bedRng() * 30, -Math.PI / 2 + (bedRng() - 0.5) * 1.5,
         ["#2e7a50", "#3f9d63", "#256b45"][i % 3]);
  }
  for (const [x, y, col] of [[64, 386, "#e86a92"], [196, 378, "#ffb454"], [330, 388, "#cdb4db"],
                             [452, 380, "#e86a3c"], [556, 390, "#ffd678"]]) {
    flowerHead(c, x, y, 15, col, "#fff0b8");
  }

  // Giant bloom on the left (difference: petal colour).
  line(c, 104, 430, 104, 330, "#2e7a50", 7);
  leaf(c, 104, 396, 52, 0.35, "#357a50");
  leaf(c, 104, 410, 46, Math.PI - 0.3, "#2e7a50");
  flowerHead(c, 104, 304, 42, alt ? "#e84f7a" : "#7a6fd0", "#ffd678");

  // Orchid stand (difference: one more flower blooms).
  rect(c, 222, 330, 52, 8, "#6a4a33");
  line(c, 228, 338, 228, 404, "#6a4a33", 5);
  line(c, 268, 338, 268, 404, "#6a4a33", 5);
  poly(c, [[230, 330], [266, 330], [260, 302], [236, 302]], "#a85f3f");
  c.beginPath();
  c.moveTo(248, 304);
  c.quadraticCurveTo(240, 262, 216, 246);
  c.strokeStyle = "#3f8f5f";
  c.lineWidth = 4;
  c.stroke();
  c.beginPath();
  c.moveTo(248, 304);
  c.quadraticCurveTo(262, 266, 282, 252);
  c.stroke();
  leaf(c, 248, 306, 38, 0.2, "#3f9d63");
  leaf(c, 248, 310, 34, Math.PI - 0.2, "#2e7a50");
  flowerHead(c, 216, 246, 15, "#f2a7c3", "#fff0f6");
  flowerHead(c, 232, 262, 13, "#e86a92", "#fff0f6");
  flowerHead(c, 282, 252, 14, "#f2a7c3", "#fff0f6");
  if (alt) flowerHead(c, 264, 270, 15, "#ffd166", "#fff6bf"); // the new bloom

  // Palm fronds framing the top corners.
  for (let i = 0; i < 5; i++) {
    leaf(c, 8, 250 + i * 8, 118 - i * 12, -0.5 + i * 0.22, i % 2 ? "#2e7a50" : "#256b45");
    leaf(c, 604, 250 + i * 8, 118 - i * 12, Math.PI + 0.5 - i * 0.22, i % 2 ? "#2e7a50" : "#256b45");
  }

  // Stone path to the fountain.
  poly(c, [[268, 560], [292, 452], [322, 452], [352, 560]], "#8d9a8b");
  const stones = rng(88);
  for (let i = 0; i < 12; i++) {
    ell(c, 292 + stones() * 40, 464 + i * 8.6, 15, 4.6, "rgba(60,75,62,0.35)");
  }

  // Fountain (difference: the jet grows taller).
  ell(c, 306, 452, 86, 20, "#5d7a72");
  ell(c, 306, 446, 80, 17, "#7fa8a0");
  ell(c, 306, 444, 68, 13, "#4a8fa8");
  rect(c, 296, 392, 20, 52, "#7fa8a0");
  ell(c, 306, 394, 40, 10, "#8fb8ae");
  ell(c, 306, 390, 34, 8, "#5aa4bc");
  circ(c, 306, 372, 11, "#8fb8ae");
  const jetTop = alt ? 306 : 338;
  c.save();
  c.strokeStyle = "rgba(190,235,250,0.9)";
  c.lineWidth = 3.4;
  c.lineCap = "round";
  for (const spread of [-34, -17, 0, 17, 34]) {
    c.beginPath();
    c.moveTo(306, 366);
    c.quadraticCurveTo(306 + spread * 0.7, jetTop, 306 + spread * 1.7, 392);
    c.stroke();
  }
  c.restore();
  for (const [x, y] of [[272, 436], [340, 436], [306, 428]]) {
    ell(c, x, y, 12, 4, "rgba(220,245,255,0.55)");
  }
  // Coins glinting in the basin.
  for (const [x, y] of [[278, 448], [322, 452], [298, 456]]) circ(c, x, y, 3.4, "#ffd678");

  // Lanterns on stands (difference: the right one lights up).
  lampPost(c, 168, 452, 0.95, true, "#22473a");
  lampPost(c, 456, 452, 0.95, alt, "#22473a"); // lantern head near (456,304)? scaled below
  lampPost(c, 556, 470, 0.8, true, "#22473a");

  // Watering can (difference: colour) and terracotta pots.
  const canColor = alt ? "#e8863c" : "#4a90a8";
  ell(c, 92, 492, 30, 7, "rgba(5,25,18,0.4)");
  rr(c, 70, 452, 46, 38, 8);
  c.fillStyle = canColor;
  c.fill();
  poly(c, [[70, 466], [44, 444], [52, 436], [72, 454]], canColor);
  ell(c, 48, 440, 9, 6, canColor, -0.7);
  c.beginPath();
  c.arc(118, 468, 15, -1.2, 1.2);
  c.strokeStyle = canColor;
  c.lineWidth = 6;
  c.stroke();
  ell(c, 93, 452, 17, 5, "rgba(255,255,255,0.35)");
  for (const [x, s] of [[146, 1], [170, 0.75]]) {
    poly(c, [[x - 16 * s, 492], [x + 16 * s, 492], [x + 12 * s, 492 - 26 * s],
             [x - 12 * s, 492 - 26 * s]], "#b06a45");
    leaf(c, x, 492 - 26 * s, 30 * s, -1.1, "#3f9d63");
    leaf(c, x, 492 - 26 * s, 26 * s, -2.0, "#2e7a50");
  }

  // Pond with lily pads (difference: the frog hops away).
  ell(c, 196, 512, 86, 30, "#2c6e8a");
  ell(c, 196, 508, 78, 25, "#3a8fae");
  const ripples = rng(66);
  for (let i = 0; i < 12; i++) {
    ell(c, 140 + ripples() * 110, 496 + ripples() * 26, 12, 3, "rgba(210,240,250,0.4)");
  }
  function lily(x, y, r) {
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, r, 0.5, Math.PI * 2 - 0.5);
    c.closePath();
    c.fillStyle = "#3f9d63";
    c.fill();
  }
  lily(182, 500, 24);
  lily(238, 520, 18);
  lily(140, 526, 15);
  flowerHead(c, 238, 514, 10, "#f2a7c3", "#ffd678");
  if (!alt) {
    const fx = 182, fy = 492;
    ell(c, fx, fy, 15, 10, "#5fae4e");
    circ(c, fx - 8, fy - 9, 5.4, "#5fae4e");
    circ(c, fx + 8, fy - 9, 5.4, "#5fae4e");
    circ(c, fx - 8, fy - 10, 2.6, "#ffffff");
    circ(c, fx + 8, fy - 10, 2.6, "#ffffff");
    circ(c, fx - 8, fy - 10, 1.3, "#17301f");
    circ(c, fx + 8, fy - 10, 1.3, "#17301f");
    c.beginPath();
    c.arc(fx, fy - 2, 7, 0.25, Math.PI - 0.25);
    c.strokeStyle = "#2e6b35";
    c.lineWidth = 2;
    c.stroke();
    circ(c, fx - 12, fy - 2, 3.4, "rgba(242,167,195,0.8)");
    circ(c, fx + 12, fy - 2, 3.4, "rgba(242,167,195,0.8)");
  }

  // Mushroom cluster (difference: cap spots change colour).
  function mushroom(x, y, s, cap, spot) {
    rr(c, x - 5 * s, y - 16 * s, 10 * s, 16 * s, 4 * s);
    c.fillStyle = "#f2e8d4";
    c.fill();
    c.beginPath();
    c.arc(x, y - 14 * s, 16 * s, Math.PI, 0);
    c.closePath();
    c.fillStyle = cap;
    c.fill();
    circ(c, x - 7 * s, y - 22 * s, 3 * s, spot);
    circ(c, x + 4 * s, y - 27 * s, 2.6 * s, spot);
    circ(c, x + 9 * s, y - 18 * s, 2.2 * s, spot);
  }
  mushroom(332, 516, 1.15, "#c94f42", alt ? "#ffd678" : "#fff4e0");
  mushroom(302, 522, 0.8, "#c94f42", alt ? "#ffd678" : "#fff4e0");
  mushroom(360, 524, 0.65, "#e8863c", "#fff4e0");

  // Bench with cushion (difference: the sleeping cat leaves).
  ell(c, 482, 500, 66, 9, "rgba(5,25,18,0.4)");
  for (let i = 0; i < 3; i++) rect(c, 424, 420 + i * 13, 116, 8, "#7a5a3f");
  rr(c, 424, 460, 116, 12, 4);
  c.fillStyle = "#8a6a48";
  c.fill();
  rr(c, 436, 448, 92, 14, 6);
  c.fillStyle = "#4a7a8a";
  c.fill();
  line(c, 434, 472, 434, 498, "#3c3c3c", 6);
  line(c, 530, 472, 530, 498, "#3c3c3c", 6);
  if (!alt) cat(c, 482, 452, 1.05, "#8a93a6");

  // Foreground grass tufts and tiny blooms.
  const tufts = rng(999);
  for (let i = 0; i < 60; i++) {
    const x = tufts() * PICTURE_W;
    const y = 500 + tufts() * 56;
    line(c, x, y, x - 4, y - 12, "#3f9d63", 2.2);
    line(c, x, y, x + 1, y - 15, "#357a50", 2.2);
    line(c, x, y, x + 5, y - 11, "#4fae72", 2.2);
    if (i % 6 === 0) circ(c, x + 8, y - 6, 3, ["#e86a92", "#ffd678", "#cdb4db"][i % 3]);
  }
}

// ---------- public entry ----------

const PAINTERS = {
  harbor: drawHarbor,
  alpine: drawAlpine,
  glasshouse: drawGlasshouse,
};

export function drawScene(c, sceneId, variant, x, y, w, h, time = 0) {
  const painter = PAINTERS[sceneId];
  if (!painter) return;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.translate(x, y);
  c.scale(w / PICTURE_W, h / PICTURE_H);
  painter(c, variant === 1, time);
  c.restore();
}
