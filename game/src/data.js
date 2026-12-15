// The Twin Harbors — scene catalogue and the hand-authored difference lists.
// Every picture is drawn twice from the same procedural scene code; the right
// copy applies the alterations named here. Coordinates live in the shared
// 612x560 picture space, so a click on either panel maps to the same point.

export const PICTURE_W = 612;
export const PICTURE_H = 560;

export const SCENES = [
  {
    id: "harbor",
    title: "Dawn at Gullmarket Harbor",
    short: "Gullmarket Harbor",
    place: "Scene 1 · the fish market wakes",
    blurb: "Fishing boats, awnings and a smug quay cat.",
    accent: "#ffb454",
    ink: "#17324a",
    diffs: [
      { id: "sun",       x: 520, y: 74,  r: 40, label: "The sun lost its rays" },
      { id: "bird",      x: 148, y: 66,  r: 34, label: "An extra gull joined the flock" },
      { id: "lighthouse",x: 60,  y: 152, r: 34, label: "The lighthouse lamp went dark" },
      { id: "bunting",   x: 306, y: 156, r: 34, label: "A bunting flag changed colour" },
      { id: "sign",      x: 252, y: 218, r: 38, label: "The fish sign changed its number" },
      { id: "window",    x: 392, y: 242, r: 32, label: "A harbour window lit up" },
      { id: "flag",      x: 502, y: 296, r: 36, label: "The tall ship flies a new flag" },
      { id: "awning",    x: 152, y: 332, r: 42, label: "A market awning changed stripes" },
      { id: "hat",       x: 332, y: 398, r: 32, label: "The fishmonger's hat changed" },
      { id: "barrel",    x: 432, y: 416, r: 34, label: "A barrel vanished from the quay" },
      { id: "boat",      x: 128, y: 488, r: 44, label: "The little boat was repainted" },
      { id: "cat",       x: 548, y: 428, r: 34, label: "The quay cat slipped away" },
    ],
  },
  {
    id: "alpine",
    title: "Dusk at the Alpine Observatory",
    short: "Alpine Observatory",
    place: "Scene 2 · first stars over the village",
    blurb: "Snowy chalets and a comet-hunting telescope.",
    accent: "#8fd0ff",
    ink: "#1b2a4d",
    diffs: [
      { id: "moon",      x: 532, y: 72,  r: 40, label: "The moon changed its phase" },
      { id: "star",      x: 138, y: 62,  r: 36, label: "A shooting star appeared" },
      { id: "cablecar",  x: 409, y: 156, r: 52, label: "The cable car slid along its wire" },
      { id: "dome",      x: 486, y: 264, r: 44, label: "The observatory dome opened" },
      { id: "clock",     x: 104, y: 218, r: 36, label: "The church clock tells a new time" },
      { id: "chalet",    x: 246, y: 302, r: 34, label: "A chalet window went dark" },
      { id: "pine",      x: 332, y: 362, r: 40, label: "The big pine lost its baubles" },
      { id: "lantern",   x: 68,  y: 384, r: 34, label: "A path lantern vanished" },
      { id: "snowman",   x: 152, y: 418, r: 40, label: "The snowman's scarf changed" },
      { id: "sign",      x: 284, y: 432, r: 38, label: "The ski sign changed its number" },
      { id: "sled",      x: 472, y: 458, r: 42, label: "The sled was repainted" },
      { id: "fox",       x: 548, y: 490, r: 36, label: "A fox crept into the snow" },
    ],
  },
  {
    id: "glasshouse",
    title: "Night in the Botanical Glasshouse",
    short: "Botanical Glasshouse",
    place: "Scene 3 · fireflies after closing time",
    blurb: "Orchids, a fountain and a frog with opinions.",
    accent: "#9fe8b1",
    ink: "#12362b",
    diffs: [
      { id: "moon",      x: 502, y: 78,  r: 40, label: "The moon changed behind the glass" },
      { id: "butterfly", x: 150, y: 152, r: 36, label: "A butterfly changed its wings" },
      { id: "sign",      x: 392, y: 184, r: 38, label: "The fern sign changed its number" },
      { id: "fireflies", x: 542, y: 214, r: 38, label: "Extra fireflies gathered" },
      { id: "orchid",    x: 246, y: 254, r: 38, label: "An orchid bloomed a new flower" },
      { id: "flower",    x: 104, y: 304, r: 44, label: "The giant bloom changed colour" },
      { id: "lantern",   x: 456, y: 392, r: 34, label: "A glasshouse lantern lit up" },
      { id: "fountain",  x: 306, y: 362, r: 44, label: "The fountain jet grew taller" },
      { id: "can",       x: 92,  y: 458, r: 38, label: "The watering can changed colour" },
      { id: "frog",      x: 182, y: 488, r: 38, label: "The frog hopped off its lily" },
      { id: "mushrooms", x: 332, y: 492, r: 38, label: "The mushrooms changed their spots" },
      { id: "cat",       x: 482, y: 448, r: 42, label: "The bench cat woke and left" },
    ],
  },
];

export const DIFFICULTIES = {
  relaxed: { label: "Relaxed", seconds: 0, hints: 3, mistakePenalty: 5 },
  timed: { label: "Timed · 5:00", seconds: 300, hints: 2, mistakePenalty: 10 },
};

// Star thresholds per scene, judged on mistakes + hints used.
export function starsFor(mistakes, hintsUsed) {
  const faults = mistakes + hintsUsed;
  if (faults <= 1) return 3;
  if (faults <= 4) return 2;
  return 1;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, "0")}`;
}
