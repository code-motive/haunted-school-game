// PIXEL ART · "midnight bell". The intro to Haunted School, a TV game for students.
//
// STORY: a dark school sleeps under the moon while its clock creeps to midnight (setup). The bell
// strikes twelve, the classrooms light up wave by wave, and a ghost rises out of the belfry and
// swoops at the viewer until its face fills the screen (transformation). HAUNTED SCHOOL crashes
// in, and the two O's of SCHOOL open as the ghost's eyes and look at you (payoff). TOKEN: the
// ghost's eyes, first on the ghost, then in the title.
//
// MEDIUM (physical): pixels are LAID, not drawn. A 240 x 135 grid of cells (16:9), each cell one
// of the sixteen palette colours below, blown up by a whole number with smoothing off (`blit`).
// A half tint is a 2x2 ordered dither, never an alpha blend; a glow is an authored ring of cells;
// a dimmed scene is a palette-index remap (DIM), never a transparency.
// MOTION GRAMMAR: everything moves in 3-frame cels (a 10 fps feel; 3 divides the 15-frame beat).
// Sprites teleport between authored poses and whole-number scales; the camera moves in whole cells.
// LIGHT: the moon, upper right, rims the building's top and right edges cool. The windows and the
// open door are the warm light; the ghost and the title are the only mint in the night.
// REALISM: a Victorian-style brick schoolhouse seen straight on (two wings with mansard roofs,
// a taller central block with a gable, clock and belfry, a spire), from knowledge of the type.
import type { Ctx, Env } from "./core";
import { rng } from "./core";
import type { Film } from "./film";
import { blit, cleanMask, limb, PixelDraft } from "./pixelArtKit";
import { hauntedIntroScore } from "./hauntedIntroScore";

export const PALETTE = [
  "#06050c", // 0 void: silhouettes, eyes, outlines
  "#110e22", // 1 deep sky, dark glass
  "#1c1736", // 2 sky
  "#2b2450", // 3 low sky, cloud shade
  "#463b74", // 4 haze, cloud
  "#9a96c8", // 5 cool rim, stars, ghost shade
  "#eef0f8", // 6 moon, ghost
  "#0d0b16", // 7 ground
  "#1b1628", // 8 roof, building dark
  "#2b2340", // 9 brick
  "#463a5c", // 10 moonlit edge
  "#b4f5dc", // 11 spectral mint: ghost glow, title
  "#4cb496", // 12 mint shade
  "#8c4418", // 13 window glow outer
  "#f0a438", // 14 window glow
  "#fff2b4", // 15 glow core
];
// the scene dimmed under the title: every colour steps down within the palette
const DIM = [0, 0, 1, 1, 2, 3, 4, 0, 7, 8, 9, 12, 3, 8, 13, 14];

const GW = 240, GH = 135, WH = 182, HZ = 170, CAM_END = 46, SKY_PAR = 0.4, T = 255;
const N = 360, CEL = 3;
// the cue table: every frame number the picture and the score share (120 bpm, 15-frame beat, 60-frame bar)
export const CUE = {
  tiltFrom: 0, tiltTo: 105,
  bongs: [120, 135, 150, 165],      // bar 3: the clock strikes, one bong per beat
  ghostIn: 180, swoop: 210,         // bar 4: the ghost materialises, then swoops
  title: 240, slam: 270,            // bar 5: HAUNTED drops letter by letter, SCHOOL slams on beat 3
  eyes: 294, end: N,
};
const dith = PixelDraft.dith;
type Pt = [number, number];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

// ---------------------------------------------------------------- the world (static), authored once
type Win = { x: number; y: number; w: number; h: number; group: number; delay: number };
const WINDOWS: Win[] = (() => {
  const out: Win[] = [], wl = [50, 62, 74, 86], wr = [147, 159, 171, 183];
  const fl2 = HZ - 36, fl1 = HZ - 16;
  [108, 125].forEach((x) => out.push({ x, y: fl2, w: 7, h: 12, group: 0, delay: 0 }));
  // floors 2 then 1 light as a chase from the centre outward, one cel per window
  [fl2, fl1].forEach((y, k) => {
    wl.forEach((x, i) => out.push({ x, y, w: 7, h: 12, group: 1 + k, delay: 3 - i }));
    wr.forEach((x, i) => out.push({ x, y, w: 7, h: 12, group: 1 + k, delay: i }));
  });
  return out;
})();
const DOOR = { x: 114, y: HZ - 18, w: 12, h: 18 };
const CLOCK: Pt = [120, HZ - 66];
const BELL: Pt = [120, HZ - 96];

const authorWorld = (): Uint8Array => {
  const w = new Uint8Array(GW * WH).fill(T);
  const set = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < GW && y < WH) w[y * GW + x] = c; };
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= GW || y >= WH ? T : w[y * GW + x]);
  const rect = (x0: number, y0: number, ww: number, hh: number, c: number) => { for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) set(x, y, c); };
  const poly = (pts: Pt[], c: number) => PixelDraft.cover(pts, GW, WH).forEach((i) => (w[i] = c));
  const r = rng(1031);

  // ---- the building, blocked in flat: wings, central block, roofs, gable, tower, spire, chimneys
  rect(40, HZ - 42, 64, 42, 9); rect(136, HZ - 42, 64, 42, 9);
  rect(104, HZ - 78, 32, 78, 9);
  rect(56, HZ - 60, 6, 10, 9); rect(55, HZ - 61, 8, 1, 8);                       // chimney, capped
  rect(180, HZ - 58, 6, 8, 9); set(180, HZ - 59, 9); set(181, HZ - 59, 9); set(184, HZ - 60, 9); set(185, HZ - 59, 9); // a broken one
  poly([[38, HZ - 42], [104, HZ - 42], [104, HZ - 52], [46, HZ - 52]], 8);       // mansard roofs
  poly([[136, HZ - 42], [202, HZ - 42], [194, HZ - 52], [136, HZ - 52]], 8);
  poly([[100, HZ - 78], [140, HZ - 78], [120, HZ - 92]], 8);                     // gable
  rect(112, HZ - 104, 16, 18, 9);                                                // tower
  poly([[109, HZ - 105], [131, HZ - 105], [120, HZ - 121]], 8);                  // spire
  // slate courses on every roof: a darker row every third, half-toned
  for (let y = 0; y < WH; y++) for (let x = 0; x < GW; x++) if (get(x, y) === 8 && y % 3 === 0 && dith(x, y, 2)) set(x, y, 7);
  // brick: faint mortar courses every four rows, the wall darkening toward the ground
  for (let y = 0; y < WH; y++) for (let x = 0; x < GW; x++) {
    if (get(x, y) !== 9) continue;
    if (y % 4 === 0 && dith(x, y, 1)) set(x, y, 8);
    else if (y > HZ - 8 && dith(x, y, clamp(y - (HZ - 8), 0, 8) >> 1)) set(x, y, 8);
    else if (x > 120 && r() < 0.012) set(x, y, 10);                           // a moonlit brick here and there
  }
  // moon rim: tops and right edges catch the moon, left edges fall dark
  const rim: [number, number, number][] = [];
  for (let y = 0; y < WH; y++) for (let x = 0; x < GW; x++) {
    const c = get(x, y); if (c !== 8 && c !== 9 && c !== 7) continue;
    if (get(x, y - 1) === T || get(x + 1, y) === T) rim.push([x, y, 10]); else if (get(x - 1, y) === T) rim.push([x, y, 8]);
  }
  rim.forEach(([x, y, c]) => set(x, y, c));
  rect(102, HZ - 79, 36, 1, 10); rect(110, HZ - 86, 20, 1, 10); rect(111, HZ - 105, 18, 1, 8); // ledges
  rect(38, HZ - 43, 66, 1, 10); rect(136, HZ - 43, 66, 1, 10);                                 // cornices
  set(120, HZ - 122, 5); set(120, HZ - 123, 5);                                                 // finial
  // belfry: an arched opening, dark inside (the bell is laid per frame)
  rect(116, HZ - 100, 8, 9, 0); rect(117, HZ - 101, 6, 1, 0);
  // clock face: a moonlit disc, a dark bezel, four hour marks
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.2) set(CLOCK[0] + x, CLOCK[1] + y, d > 4.9 ? 8 : 6); }
  [[0, -4], [4, 0], [0, 4], [-4, 0]].forEach(([x, y]) => set(CLOCK[0] + x, CLOCK[1] + y, 5));
  // windows, unlit: frame, arched top, mullion and transom, a lit sill, a moon glint
  WINDOWS.forEach(({ x, y, w: ww, h }) => {
    rect(x - 1, y - 1, ww + 2, h + 2, 8); rect(x, y, ww, h, 1);
    set(x, y, 8); set(x + ww - 1, y, 8);
    rect(x + 3, y, 1, h, 8); rect(x, y + 5, ww, 1, 8);
    rect(x - 2, y + h, ww + 4, 1, 10); rect(x - 2, y + h + 1, ww + 4, 1, 8);
    set(x + ww - 2, y + 1, 4);
  });
  // the door: arched, panelled, shut; steps below
  rect(DOOR.x - 1, DOOR.y - 1, DOOR.w + 2, DOOR.h + 1, 8); rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h, 7);
  [[0, 0], [1, 0], [0, 1], [DOOR.w - 1, 0], [DOOR.w - 2, 0], [DOOR.w - 1, 1]].forEach(([dx, dy]) => set(DOOR.x + dx, DOOR.y + dy, 8));
  rect(DOOR.x + 5, DOOR.y + 1, 2, DOOR.h - 1, 8); rect(DOOR.x + 1, DOOR.y + 8, DOOR.w - 2, 1, 8);
  rect(110, HZ - 2, 20, 1, 10); rect(109, HZ - 1, 22, 1, 8);

  // ---- ground, path, grass
  rect(0, HZ, GW, WH - HZ, 7);
  poly([[113, HZ], [127, HZ], [146, WH], [94, WH]], 8);
  for (let y = HZ; y < WH; y++) for (let x = 0; x < GW; x++) if (get(x, y) === 8 && (y + x) % 5 === 0 && dith(x, y, 1)) set(x, y, 9);
  for (let k = 0; k < 40; k++) { const x = Math.floor(r() * GW), y = HZ + 1 + Math.floor(r() * 6); if (get(x, y) === 7) { set(x, y, 8); set(x, y - 1, 8); } }

  // ---- the dead tree, a near silhouette in the void colour, its branches gnarled toward the school
  const tm = new Uint8Array(GW * WH);
  const addPoly = (p: Pt[]) => PixelDraft.cover(p, GW, WH).forEach((i) => (tm[i] = 1));
  addPoly([[13, HZ + 1], [27, HZ + 1], [23, HZ - 20], [22, HZ - 40], [19, HZ - 40], [18, HZ - 20]]);
  addPoly(limb([[20, HZ - 36], [13, HZ - 48], [7, HZ - 55], [2, HZ - 64]], 2.2, 0.7));
  addPoly(limb([[21, HZ - 38], [28, HZ - 52], [36, HZ - 58], [45, HZ - 70]], 2.2, 0.7));
  addPoly(limb([[20, HZ - 40], [21, HZ - 56], [17, HZ - 72]], 1.8, 0.6));
  addPoly(limb([[30, HZ - 54], [38, HZ - 52], [44, HZ - 55]], 1.0, 0.5));
  addPoly(limb([[10, HZ - 51], [6, HZ - 46], [1, HZ - 47]], 1.0, 0.5));
  addPoly(limb([[19, HZ - 62], [25, HZ - 70], [27, HZ - 77]], 1.0, 0.5));
  addPoly(limb([[24, HZ - 4], [32, HZ + 1]], 1.6, 0.8)); addPoly(limb([[16, HZ - 4], [8, HZ + 1]], 1.6, 0.8)); // roots
  const tc = cleanMask(tm, GW, WH);
  for (let i = 0; i < GW * WH; i++) if (tc[i]) w[i] = 0;
  for (let y = 0; y < WH; y++) for (let x = 0; x < GW; x++) if (tc[y * GW + x] && !tc[y * GW + x + 1] && x + 1 < GW && y < HZ && dith(x, y, 2)) set(x, y, 3); // cool rim, right side

  // ---- the iron fence in the foreground, open at the gate
  for (let x = 2; x < GW; x += 6) {
    if (x > 98 && x < 142) continue;
    rect(x, HZ + 4, 1, 14, 0); set(x, HZ + 2, 0); rect(x - 1, HZ + 3, 3, 1, 0);
  }
  [HZ + 7, HZ + 12].forEach((y) => { rect(0, y, 100, 1, 0); rect(141, y, 99, 1, 0); });
  [[98, 99], [141, 142]].forEach(([a]) => { rect(a, HZ + 1, 2, 17, 0); rect(a, HZ, 2, 1, 10); });
  return w;
};

// ---------------------------------------------------------------- sprites
type Sprite = { w: number; h: number; c: Uint8Array };
const GHOST_BODY = [
  "......######......",
  "....##########....",
  "...############...",
  "..##############..",
  "..##############..",
  "..###oo####oo###..",
  "..###oo####oo###..",
  "..##############..",
  ".################.",
  ".######mmmm######.",
  ".#######mm#######.",
  ".################.",
  ".################.",
  ".################.",
  ".################.",
];
const HEMS = [[".###..####..####..", "..#....##....##..."], ["..####..####..###.", "...##....##....#.."]];
// '#' sheet, 'o' eye, 'm' mouth. The sheet is shaded away from the moon (lower left, cool 5), and
// carries its own glow: a full ring of mint shade, then a half-toned second ring.
const ghostSprite = (hem: number): Sprite => {
  const rows = [...GHOST_BODY, ...HEMS[hem]], P = 2, w = rows[0].length + 2 * P, h = rows.length + 2 * P;
  const body = new Uint8Array(w * h), c = new Uint8Array(w * h).fill(T);
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ".") body[(j + P) * w + i + P] = ch === "#" ? 1 : ch === "o" ? 2 : 3; }));
  const B = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : body[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const b = B(x, y), i = y * w + x;
    if (b === 2 || b === 3) c[i] = 0;
    else if (b === 1) c[i] = !B(x - 1, y) || !B(x - 1, y + 1) || (!B(x, y + 2) && y > h / 2) ? 5 : 6;
  }
  const ring1 = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!B(x, y)) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (B(x + dx, y + dy)) ring1[y * w + x] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (B(x, y)) continue;
    if (ring1[i]) { c[i] = 12; continue; }
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h && ring1[yy * w + xx]) near = true; }
    if (near && dith(x, y, 2)) c[i] = 12;
  }
  return { w, h, c };
};
const BAT = [["#.....#", "##.#.##", ".#####.", "...#..."], ["...#...", ".#####.", "##...##", "#.....#"]];

// 5 x 7 capitals, laid by hand
const GLYPH: Record<string, string[]> = {
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
};
const S = 4, ADV = 6 * S;                        // glyph cell size, advance per letter
const LINES = [{ text: "HAUNTED", y: 22 }, { text: "SCHOOL", y: 60 }];
const lineX = (text: string) => Math.round((GW - (text.length * ADV - S)) / 2);

// ---------------------------------------------------------------- the frame
class Frame {
  b = new Uint8Array(GW * GH);
  set(x: number, y: number, c: number) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < GW && y < GH) this.b[y * GW + x] = c; }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= GW || y >= GH ? -1 : this.b[y * GW + x]; }
  sprite(s: Sprite, cx: number, cy: number, k: number, level = 4) {
    const x0 = Math.round(cx - (s.w * k) / 2), y0 = Math.round(cy - (s.h * k) / 2);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const c = s.c[j * s.w + i]; if (c === T) continue;
      for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) { const x = x0 + i * k + xx, y = y0 + j * k + yy; if (level >= 4 || dith(x, y, level)) this.set(x, y, c); }
    }
  }
}

const MOON: Pt = [196, 40], MR = 12;
const skyColor = (x: number, sy: number) => {
  const band = (a: number, b: number, lo: number, hi: number) => { const l = clamp(Math.floor(((sy - a) / (b - a)) * 5), 0, 4); return l >= 4 ? hi : dith(x, sy, l) ? hi : lo; };
  let c = sy < 56 ? 1 : sy < 76 ? band(56, 76, 1, 2) : sy < 112 ? 2 : sy < 132 ? band(112, 132, 2, 3) : 3;
  const d = Math.hypot(x - MOON[0], sy - MOON[1]);
  if (d < MR + 9) { const l = d < MR + 3 ? 3 : d < MR + 6 ? 2 : 1; if (dith(x, sy, l)) c = Math.min(4, c + 1); }
  return c;
};
type Cloud = { x0: number; y: number; v: number; blobs: [number, number, number][] };
const CLOUDS: Cloud[] = [
  { x0: 262, y: 52, v: 1 / 3, blobs: [[0, 0, 7], [9, -3, 8], [18, 0, 6], [-8, 2, 5], [26, 2, 4]] },
  { x0: 120, y: 92, v: 1 / 5, blobs: [[0, 0, 6], [10, -2, 7], [21, 1, 5], [-9, 1, 4]] },
];
const STARS = (() => { const r = rng(77), s: { x: number; y: number; p: number; o: number }[] = []; while (s.length < 70) { const x = Math.floor(r() * GW), y = Math.floor(r() * 110); if (Math.hypot(x - MOON[0], y - MOON[1]) > MR + 10) s.push({ x, y, p: 6 + Math.floor(r() * 14), o: Math.floor(r() * 20) }); } return s; })();
const BATS = [{ f0: 3, y0: 46, x0: 250, v: 2.2, k: 2, amp: 5 }, { f0: 36, y0: 30, x0: 250, v: 1.6, k: 1, amp: 3 }, { f0: 54, y0: 62, x0: 250, v: 1.9, k: 1, amp: 4 }];
const camAt = (q: number) => Math.round(CAM_END * ease(clamp((q - CUE.tiltFrom) / (CUE.tiltTo - CUE.tiltFrom), 0, 1)));
// window state: lit from its group's bong plus its chase delay, with one flicker cel off
const litAt = (wn: { group: number; delay: number }, q: number) => {
  const t0 = CUE.bongs[wn.group] + wn.delay * CEL; if (q < t0) return false;
  return q - t0 !== CEL;
};
const GHOST_REST: Pt = [156, 20];
const ghostRise = (q: number): Pt => {
  const t = clamp((q - CUE.ghostIn) / (CUE.swoop - CUE.ghostIn), 0, 1), bob = Math.round(Math.sin((q / CEL) * 0.9));
  return [Math.round(120 + (GHOST_REST[0] - 120) * ease(t)), Math.round(28 + (GHOST_REST[1] - 28) * ease(t)) + bob];
};
const SWOOP_K = [1, 2, 2, 3, 4, 5, 6, 8, 11, 15];

type Cache = { world: Uint8Array; ghosts: Sprite[] };
const cached = (env: Env): Cache => {
  let v = env.cache.get("hauntedIntro") as Cache | undefined;
  if (!v) { v = { world: authorWorld(), ghosts: [ghostSprite(0), ghostSprite(1)] }; env.cache.set("hauntedIntro", v); }
  return v;
};

const scene = (fr: Frame, q: number, cam: number, env: Env, titlePhase: boolean) => {
  const { world } = cached(env), skyOff = Math.round(cam * SKY_PAR);
  // sky, stars, moon, clouds (sky coordinates move at 0.4 of the camera)
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) fr.b[y * GW + x] = skyColor(x, y + skyOff);
  const cel = q / CEL;
  STARS.forEach((s) => { const y = s.y - skyOff, ph = (cel + s.o) % s.p; if (fr.get(s.x, y) > 2) return; fr.set(s.x, y, ph === 0 ? 6 : ph === 1 ? 4 : 5); if (ph === 0) { fr.set(s.x - 1, y, 4); fr.set(s.x + 1, y, 4); fr.set(s.x, y - 1, 4); fr.set(s.x, y + 1, 4); } });
  const my = MOON[1] - skyOff;
  for (let y = -MR; y <= MR; y++) for (let x = -MR; x <= MR; x++) {
    const d = Math.hypot(x, y); if (d > MR + 0.4) continue;
    let c = 6; if (x + y < -2 && d > MR - 3 && dith(MOON[0] + x, my + y, d > MR - 1.5 ? 4 : 2)) c = 5; // terminator on the side away from the sun
    fr.set(MOON[0] + x, my + y, c);
  }
  [["..##..", ".####.", "#####.", ".###.."], [".##", "###", "##."], ["##.", ".##"]].forEach((rows, k) => {
    const [ox, oy] = [[-6, -5], [2, 1], [-3, 5]][k];
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "#") fr.set(MOON[0] + ox + i, my + oy + j, 5); }));
  });
  CLOUDS.forEach((cl) => {
    const cx = Math.round(cl.x0 - cl.v * q), cy = cl.y - skyOff;
    for (let y = cy - 12; y <= cy + 6; y++) for (let x = cx - 16; x <= cx + 34; x++) {
      if (y > cy + 4) continue;                                                   // flat underside
      const inside = cl.blobs.some(([bx, by, br]) => Math.hypot(x - cx - bx, (y - cy - by) * 1.4) <= br);
      if (!inside) continue;
      const lit = !cl.blobs.some(([bx, by, br]) => Math.hypot(x - cx - bx, (y - 2 - cy - by) * 1.4) <= br);
      fr.set(x, y, lit && Math.hypot(x - MOON[0], y - my) < 40 ? 5 : y > cy + 1 || (y > cy - 1 && dith(x, y, 2)) ? 3 : 4);
    }
  });
  if (!titlePhase) BATS.forEach((b) => {
    if (q < b.f0) return;
    const x = Math.round(b.x0 - b.v * (q - b.f0)), y = Math.round(b.y0 + b.amp * Math.sin((q - b.f0) / 12)) - skyOff, pose = BAT[cel % 2];
    pose.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "#") for (let yy = 0; yy < b.k; yy++) for (let xx = 0; xx < b.k; xx++) fr.set(x + i * b.k + xx, y + j * b.k + yy, 0); }));
  });
  // the school, in world coordinates
  for (let y = 0; y < GH; y++) { const wy = y + cam; if (wy >= WH) break; for (let x = 0; x < GW; x++) { const c = world[wy * GW + x]; if (c !== T) fr.b[y * GW + x] = c; } }
  const W = (x: number, y: number, c: number) => fr.set(x, y - cam, c);
  // windows: lit glass, a hot corner in each pane, the bottom row cooler. Under the title a few go dark for a cel.
  WINDOWS.forEach((wn, k) => {
    let on = titlePhase || litAt(wn, q);
    if (titlePhase && ((cel + k * 7) % 23 === 0)) on = false;
    if (!on) return;
    for (let y = wn.y; y < wn.y + wn.h; y++) for (let x = wn.x; x < wn.x + wn.w; x++) {
      if (x === wn.x + 3 || y === wn.y + 5 || (y === wn.y && (x === wn.x || x === wn.x + wn.w - 1))) continue;
      W(x, y, y >= wn.y + wn.h - 2 ? 13 : 14);
    }
    [[1, 1], [4, 1], [1, 6], [4, 6]].forEach(([dx, dy]) => W(wn.x + dx, wn.y + dy, 15));
  });
  // the door swings open on the first bong: a warm doorway, light spilling down the path
  if (titlePhase || q >= CUE.bongs[0]) {
    for (let y = DOOR.y + 1; y < DOOR.y + DOOR.h; y++) for (let x = DOOR.x + 1; x < DOOR.x + DOOR.w - 1; x++) W(x, y, Math.abs(x - (DOOR.x + 5.5)) < 3 && y > DOOR.y + 3 ? 14 : 13);
    for (let y = HZ; y < HZ + 9; y++) for (let x = 104; x < 137; x++) if (Math.abs(x - 120) < 6 + (y - HZ) && dith(x, y, y < HZ + 4 ? 2 : 1) && world[y * GW + x] === 8) W(x, y, 13);
  }
  // clock: the minute hand sweeps up to twelve as the camera comes down, the face flashes on each bong
  const strike = CUE.bongs.some((b) => q >= b && q < b + CEL);
  if (strike) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) < 4.9) W(CLOCK[0] + x, CLOCK[1] + y, 15);
  const tm = clamp(q / CUE.bongs[0], 0, 1), am = -Math.PI / 2 - (1 - tm) * (Math.PI / 2), ah = -Math.PI / 2 - (1 - tm) * (Math.PI / 24);
  const hand = (a: number, len: number) => { for (let s = 0; s <= len; s++) W(Math.round(CLOCK[0] + Math.cos(a) * s), Math.round(CLOCK[1] + Math.sin(a) * s), 0); };
  hand(ah, 2.6); hand(am, 4.2);
  // the bell swings while it strikes; after the last bong the belfry fills with mint light
  const swing = q >= CUE.bongs[0] && q < CUE.bongs[3] + 2 * CEL ? (cel % 2 ? 1 : -1) : 0;
  const bell = ["..##..", ".####.", ".####.", "######", "..##.."];
  if (q >= CUE.bongs[3] && q < CUE.swoop) for (let y = BELL[1] - 5; y < BELL[1] + 5; y++) for (let x = 116; x < 124; x++) if (world[y * GW + x] === 0 && dith(x, y, clamp((q - CUE.bongs[3]) / CEL, 1, 4))) W(x, y, 12);
  bell.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "#") W(BELL[0] - 3 + i + swing, BELL[1] - 2 + j, j === 4 ? 7 : i < 3 ? 13 : 14); }));
};

const drawTitle = (fr: Frame, q: number) => {
  const mask = new Uint8Array(GW * GH), shade = new Uint8Array(GW * GH);
  const r = rng(4242), drips: { x: number; y: number; L: number }[] = [];
  LINES.forEach(({ text, y: ly }, li) => {
    const x0 = lineX(text);
    [...text].forEach((ch, i) => {
      // HAUNTED falls letter by letter on the cels; SCHOOL slams down whole on beat 3
      const land = li === 0 ? CUE.title + 6 + i * CEL : CUE.slam;
      const dy = q < land - 6 ? null : q < land - 3 ? (li ? -30 : -24) : q < land ? (li ? -12 : -10) : q < land + CEL ? (li ? 3 : 2) : 0;
      if (dy === null) return;
      const g = GLYPH[ch], gx = x0 + i * ADV, gy = ly + dy;
      g.forEach((row, j) => [...row].forEach((c, k) => {
        if (c !== "#") return;
        for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
          const x = gx + k * S + xx, y = gy + j * S + yy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
          const i2 = y * GW + x; mask[i2] = 1;
          // the top edge of every stroke catches the light; the lower rows go to mint shade through a dither
          shade[i2] = (yy === 0 && (j === 0 || g[j - 1][k] !== "#")) ? 6 : j >= 5 ? 12 : j === 4 && yy >= 2 && dith(x, y, 2) ? 12 : 11;
        }
        // drips only off a letter's foot, a few per word; HAUNTED's stay short of the line below
        if (dy === 0 && j === 6 && r() < 0.3) drips.push({ x: gx + k * S + 1 + Math.floor(r() * 2), y: gy + (j + 1) * S, L: li ? 4 + Math.floor(r() * 9) : 2 + Math.floor(r() * 3) });
      }));
    });
  });
  const M = (x: number, y: number) => (x < 0 || y < 0 || x >= GW || y >= GH ? 0 : mask[y * GW + x]);
  // drop shadow two cells down-right, then a one-cell void outline, then the letters
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!M(x, y) && M(x - 2, y - 2)) fr.set(x, y, 0);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!M(x, y)) { let n = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M(x + dx, y + dy)) n = true; if (n) fr.set(x, y, 0); }
  for (let i = 0; i < GW * GH; i++) if (mask[i]) fr.b[i] = shade[i];
  // drips run out of SCHOOL and HAUNTED once they have landed; one drop lets go at the end
  if (q >= CUE.slam + CEL) {
    const grow = Math.floor((q - CUE.slam - CEL) / (2 * CEL));
    drips.forEach((d, k) => {
      const len = Math.min(d.L, grow + 1 - (k % 3));
      for (let s = 0; s < len; s++) { fr.set(d.x, d.y + s, 12); fr.set(d.x + 1, d.y + s, 12); }
      if (len > 0) { fr.set(d.x - (len === d.L ? 1 : 0), d.y + len, 11); fr.set(d.x, d.y + len, 11); fr.set(d.x + 1, d.y + len, 11); fr.set(d.x + (len === d.L ? 2 : 1), d.y + len, 11); }
      if (k === 2 && q >= 330) { const fy = d.y + d.L + 2 + ((q - 330) / CEL) * 3; fr.set(d.x, fy, 11); fr.set(d.x + 1, fy, 11); fr.set(d.x, fy + 1, 12); fr.set(d.x + 1, fy + 1, 12); }
    });
  }
  // the token: the two O's of SCHOOL open as the ghost's eyes and look around, then at you
  if (q >= CUE.eyes) {
    const x0 = lineX("SCHOOL"), y0 = LINES[1].y;
    const open = q < 300 ? 0 : q < 303 ? 1 : q < 306 ? 2 : q < 345 ? 3 : q < 348 ? 1 : q < 351 ? 0 : q < 354 ? 1 : 3;
    const [px, py] = q < 318 ? [-3, 0] : q < 333 ? [3, 0] : [0, 2];
    [3, 4].forEach((li) => {
      const hx = x0 + li * ADV + S, hy = y0 + S, cx = hx + 6, cy = hy + 10;
      for (let y = hy; y < hy + 5 * S; y++) for (let x = hx; x < hx + 3 * S; x++) {
        const ex = (x + 0.5 - cx) / 5.2, ey = (y + 0.5 - cy) / 8.6, inEye = ex * ex + ey * ey <= 1, lid = Math.abs(y + 0.5 - cy) < [0, 2.5, 5.5, 99][open];
        let c = 0;
        if (inEye && lid) c = 6;
        if (inEye && lid && Math.abs(x + 0.5 - (cx + px)) <= 2 && Math.abs(y + 0.5 - (cy + py)) <= 3) c = 0;
        if (open === 0 && Math.abs(y + 0.5 - cy) < 0.6 && Math.abs(x + 0.5 - cx) < 4.5) c = 12;
        fr.set(x, y, c);
      }
      if (open === 3) fr.set(cx + px + 1, cy + py - 2, 5);                       // the catchlight
    });
  }
};

const draw = (ctx: Ctx, f: number, env: Env) => {
  const q = f - (f % CEL), fr = new Frame(), cam = camAt(q), titlePhase = q >= CUE.title;
  scene(fr, q, cam, env, titlePhase);
  const { ghosts } = cached(env), ghost = ghosts[(q / CEL) % 2];
  if (!titlePhase && q >= CUE.ghostIn) {
    if (q < CUE.swoop) { const [x, y] = ghostRise(q); fr.sprite(ghost, x, y, 1, clamp((q - CUE.ghostIn) / CEL + 1, 1, 4)); }
    else {
      // the swoop: whole-number scales, the face closing on the screen centre until its eyes fill the frame
      const c = Math.min(SWOOP_K.length - 1, (q - CUE.swoop) / CEL), t = (c / (SWOOP_K.length - 1)) ** 2, [x0, y0] = ghostRise(CUE.swoop);
      fr.sprite(ghost, x0 + (GW / 2 - x0) * t, y0 + (GH / 2 + 8 - y0) * t, SWOOP_K[c]);
    }
  }
  if (titlePhase) {
    for (let i = 0; i < GW * GH; i++) fr.b[i] = DIM[fr.b[i]];
    drawTitle(fr, q);
  }
  // SCHOOL lands hard: the screen shakes for four cels
  const shake = [[2, 1], [-2, -1], [1, 0]][(q - CUE.slam) / CEL];
  if (q >= CUE.slam && shake) {
    const [sx, sy] = shake, out = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const xx = x - sx, yy = y - sy; out[y * GW + x] = xx < 0 || yy < 0 || xx >= GW || yy >= GH ? 0 : fr.b[yy * GW + xx]; }
    fr.b = out;
  }
  blit(ctx, fr.b, GW, GH, PALETTE, Math.round(env.W * env.scale), Math.round(env.H * env.scale), PALETTE[0]);
};

export const hauntedIntro: Film = {
  meta: {
    title: "Haunted School - midnight bell", W: 1920, H: 1080, fps: 30, bpm: 120, durationFrames: N, kind: "story", step: CEL,
    score: { tempo: 120, form: "intro(2) strike(1) rise(1) title(2)", grid: true },
    sync: [...CUE.bongs.map((frame, i) => ({ frame, label: `bong ${i + 1}` })), { frame: CUE.title, label: "title hit" }, { frame: CUE.slam, label: "SCHOOL slam" }],
    captions: [{ from: CUE.slam, to: N, text: "HAUNTED SCHOOL" }],
    poster: 339,
  },
  assets: { images: {} },
  shots: [{ id: "night", start: 0, end: CUE.title, draw }, { id: "title", start: CUE.title, end: N, draw: (ctx, f, env) => draw(ctx, f + CUE.title, env) }],
  audio: hauntedIntroScore,
};
