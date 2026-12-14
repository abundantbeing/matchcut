import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { fontsource, nodeCanvas, useFonts } from 'matchcut/node';
import { MOULDS, soldierMesh } from './army.mjs';
import { outline } from './head.mjs';

await nodeCanvas();
const here = import.meta.url;
const fonts = await useFonts([fontsource('@fontsource/fraunces', { weight: 600, from: here })]);

const concept = JSON.parse(readFileSync(new URL('./concept.json', here), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({
  name: 'The Clay Army',
  colors: { bg: '#060608', ink: '#efe4d4', primary: '#a8704d', accent: '#7cc4ae', danger: '#d8443a' },
  fonts: { display: 'Fraunces' },
});
const paper = mc.mergeBrand({ ...brand, colors: { bg: '#f2ece1', ink: '#17130e', primary: '#46566a', accent: '#c2431b', danger: '#8f2fb0' } });
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const type = mc.typeSystem({ fps, entrance: 'rise', duration: 0.8, stagger: 0.08, weight: 600, curve: 'expoOut' });

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const local = (id, frame) => mc.clamp01((frame - startOf(id)) / framesOf(id));
const copy = (id) => beat(id).copy;
const lens = (mm) => mc.focalForMm(mm, H);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

const HEAD = [0, 1.74, 0];
const hero = soldierMesh(MOULDS[0], { segments: 48 });
const moulds = MOULDS.map((p) => soldierMesh(p, { segments: 18 }));
const distant = MOULDS.map((p) => soldierMesh(p, { segments: 10, resolution: 26 }));
const STEP = 0.85;
const CORRIDOR = 4 * STEP + 2.2;
const corridorOf = (x) => Math.round((x - STEP / 2) / CORRIDOR);
const WALL_START = 2;
const ranks = [];
const place = (x, z, r, c) => {
  if (Math.abs(x) < 1e-6 && z === 0) return;
  const d = Math.hypot(x / 9, (z - 5) / 14);
  ranks.push({
    at: [x + (mc.hash(r, c, 1) - 0.5) * 0.07, 0, z + (mc.hash(r, c, 2) - 0.5) * 0.1],
    mould: Math.floor(mc.hash(r, c, 3) * 8),
    yaw: (mc.hash(r, c, 4) - 0.5) * 0.14,
    scale: 0.96 + 0.07 * mc.hash(r, c, 5),
    gain: (0.78 + 0.26 * mc.hash(r, c, 6)) * (0.5 + 0.5 * Math.exp(-d * d)),
  });
};
for (let r = 0; r < 2; r += 1) for (let c = -14; c <= 14; c += 1) place(c * STEP, r * 1.1, r, c);
for (let k = -2; k <= 2; k += 1) {
  for (let r = 2; r < 23; r += 1) {
    for (let c = -1; c <= 2; c += 1) place(k * CORRIDOR + c * STEP, WALL_START + 0.6 + (r - 2) * 1.1, r, c + 10 * k);
  }
}

const smooth = (a, b, x) => {
  const t = mc.clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const pitHeight = (x, z) => {
  const k = corridorOf(x);
  const wx = Math.abs(x - (k * CORRIDOR + STEP / 2 + CORRIDOR / 2));
  const wx2 = Math.abs(x - (k * CORRIDOR + STEP / 2 - CORRIDOR / 2));
  const edge = Math.min(wx, wx2);
  const worn = 0.14 * (mc.fbm3(x * 0.7, 0, z * 0.7, 3, 4) - 0.5);
  const wall = (1.65 + worn) * (1 - smooth(0.95, 1.35, edge + 0.12 * mc.noise2(z * 1.3, x, 7))) * smooth(WALL_START - 0.6, WALL_START + 0.2, z);
  const side = 2.4 * smooth(13.4, 14.4, Math.abs(x)) + 2.4 * smooth(-3.6, -4.6, z);
  return Math.max(wall, side) + 0.03 * (mc.noise2(x * 3, z * 3, 9) - 0.5);
};
const pit = mc.transformMesh(
  mc.heightfield((u, v) => pitHeight(u * 16, 14 + v * 20), { width: 32, height: 40, columns: 230, rows: 290, depth: 1 }),
  ([x, y, z]) => [x, -z, y + 14],
);
const lightAt = (sweep) => ({ key: mc.normalize([-0.85 + 1.2 * sweep, 0.7, -0.35]), keyGain: 0.95, back: mc.normalize([0.8, 0.35, 0.7]), backGain: 1.8, ambient: 0.07, specular: 0.14, fog: 0.025 });

const drawArmy = (f, cam, light, o = {}) => {
  mc.drawMesh(f, cam, pit, { mat: mc.MAT.deep, light: { ...light, specular: 0 }, gain: 0.8 });
  for (const s of ranks) {
    const dz = mc.distance(s.at, cam.pos);
    if (dz > 45) continue;
    const mesh = (dz < 7 ? moulds : distant)[s.mould];
    mc.drawMesh(f, cam, mesh, { pose: { at: s.at, rotate: [0, s.yaw, 0], scale: s.scale }, mat: mc.MAT.brand, light, gain: 0.95 * s.gain });
  }
  mc.drawMesh(f, cam, hero, { mat: mc.MAT.brand, light, gain: o.heroGain ?? 1 });
};

const faceCam0 = mc.aim([0.02, HEAD[1] + 0.01, -0.95], [0, HEAD[1] - 0.04, 0], { focal: lens(85) });
const askCam = (frame) => {
  const k = mc.ease.out(local('ask', frame));
  return mc.aim(mix([0.02, HEAD[1] + 0.01, -1.12], faceCam0.pos, k), [0, HEAD[1] - 0.04, 0], { focal: lens(85) });
};
const facePoint = (u, v) => {
  const x = u * 0.078 * 1.05;
  const y = HEAD[1] + v * 0.13 * 1.05;
  const z = -0.1 * Math.sqrt(Math.max(0, 1 - u * u * 0.9)) - 0.01;
  return [x, y, z];
};
const arc = (n, fn) => Array.from({ length: n + 1 }, (_, k) => fn(k / n));
const uv = (pts) => pts.map(([x, y]) => [x / 0.078, y / 0.13]);
const faceStrokes = (p) => {
  const b = p.brow ?? 0;
  const curl = p.curl ?? 1;
  const nose = p.nose ?? 1;
  const ey = 0.012 + b * 0.5;
  const shape = outline(p, { top: 0.12, bottom: -0.113, rows: 44 });
  const strokes = [[...shape, shape[0]]];
  strokes.push(arc(24, (t) => [0.026 + 0.024 * Math.cos(Math.PI * (1.08 - 1.16 * t)), 0.113 + 0.024 * Math.sin(Math.PI * (1.08 - 1.16 * t))]));
  strokes.push(arc(20, (t) => [-0.064 + 0.128 * t, 0.04 + 0.006 * Math.sin(Math.PI * t) - 0.01 * (2 * t - 1) ** 4]));
  for (const s of [-1, 1]) {
    strokes.push(arc(12, (t) => [s * (0.011 + 0.04 * t), 0.03 + b + 0.004 * Math.sin(Math.PI * (0.25 + 0.75 * t)) - 0.003 * t]));
    strokes.push(arc(12, (t) => [s * (0.016 + 0.029 * t), ey + 0.0068 * Math.sin(Math.PI * t) ** 0.8]));
    strokes.push(arc(10, (t) => [s * (0.017 + 0.027 * t), ey - 0.0042 * Math.sin(Math.PI * t)]));
    strokes.push([[s * 0.004, -0.048], [s * 0.013, -0.0535], [s * 0.023, -0.054], [s * 0.031, -0.049], [s * 0.035, -0.04 + 0.006 * (curl - 1)]]);
  }
  const tip = 0.012 + 0.002 * (nose - 1);
  strokes.push([[-0.008, 0.02], [-0.009, -0.01], [-0.012, -0.03], [-0.02, -0.039], [-0.017, -0.046], [-0.007, -0.0455], [0, -0.034 - tip], [0.007, -0.0455], [0.017, -0.046], [0.02, -0.039], [0.012, -0.03]]);
  strokes.push(arc(12, (t) => [-0.018 + 0.036 * t, -0.063 + 0.0012 * Math.sin(Math.PI * t)]));
  strokes.push(arc(10, (t) => [-0.013 + 0.026 * t, -0.071 - 0.006 * Math.sin(Math.PI * t)]));
  strokes.push(arc(10, (t) => [-0.016 + 0.032 * t, -0.094 - 0.003 * Math.sin(Math.PI * t)]));
  return strokes.map(uv);
};

const eachStroke = (strokes, map, t, fn) => {
  const n = strokes.length;
  strokes.forEach((s, k) => {
    const u = mc.clamp01((t - (k / n) * 0.55) / 0.45);
    if (u > 0) fn(s.map(([a, b]) => map(a, b)).filter(Boolean), mc.ease.inOut(u));
  });
};
const drawStrokes = (f, strokes, map, t, o) => eachStroke(strokes, map, t, (pts, u) => mc.tracePath(f, pts, u, { lum: o.lum ?? 1, mat: o.mat ?? mc.MAT.ink, width: o.width }));
const INK = paper.colors.ink;
const inkStrokes = (ctx, strokes, map, t, o) => eachStroke(strokes, map, t, (pts, u) => mc.inkPath(ctx, pts, u, { color: INK, width: o.width, head: o.head }));

const onCam = (cam) => {
  const b = mc.basis(cam, W, H);
  return (u, v) => {
    const s = mc.project(b, facePoint(u, v));
    return s ? [s[0], s[1]] : null;
  };
};
const HERO_STROKES = faceStrokes(MOULDS[0]);

const faceCam = (frame) => {
  const k = mc.ease.inOut(local('face', frame));
  return mc.aim(mix(faceCam0.pos, [0.06, HEAD[1] - 0.0, -0.6], k), mix([0, HEAD[1] - 0.04, 0], [0, HEAD[1] - 0.02, 0], k), { focal: lens(85 + 10 * k) });
};
const faceEnd = faceCam(startOf('face') + framesOf('face'));
const RANKS_END = [0.6, 7.4, -5.6];
const ranksCam = (frame) => {
  const k = local('ranks', frame);
  const u = mc.ease.inOut(k);
  const pos = mix(faceEnd.pos, RANKS_END, u);
  const look = mix([0, HEAD[1] - 0.02, 0], [0.4, -0.6, 9.5], mc.ease.inOut(Math.min(1, k * 1.1)));
  return mc.aim(pos, look, { focal: lens(95 - 57 * u) });
};

const look = { look: 'smooth' };
const post = { bloom: 0.6, vignette: 0.55, grain: 0.035 };
const flat = { bloom: 0, vignette: 0.15, grain: 0.03 };
const GRID = { cols: 8, rows: 3 };

const shots = {
  ask: {
    look,
    post: flat,
    brand: paper,
    subject: () => [0.5, 0.47, 0.5],
    overlay: (ctx, frame) => {
      const k = local('ask', frame);
      inkStrokes(ctx, HERO_STROKES, onCam(askCam(frame)), 0.34 + 0.66 * mc.clamp01(k / 0.85), { width: H * 0.0035, head: H * 0.0045 });
    },
    draw: (f, frame) => {
      type.caption(f, frame, W / 2, H * 0.88, copy('ask'), { at: startOf('ask') + Math.round(0.3 * fps), role: 'title', size: H * 0.064, mat: mc.MAT.ink });
    },
  },
  face: {
    look,
    post,
    subject: () => [0.5, 0.47, 0.5],
    draw: (f, frame) => {
      const k = local('face', frame);
      const cam = faceCam(frame);
      drawArmy(f, cam, lightAt(mc.ease.inOut(k)));
      mc.haze(f, { start: 3, density: 0.03 });
      mc.defocus(f, { focus: mc.distance(cam.pos, HEAD) - 0.09, aperture: 2.2, max: 8 });
      const ghost = 1 - mc.ease.out(mc.clamp01((frame - startOf('face')) / (0.5 * fps)));
      if (ghost > 0) drawStrokes(f, HERO_STROKES, onCam(cam), 1, { width: H * 0.004, lum: 0.9 * ghost, mat: mc.MAT.accent });
      mc.graduate(f, { edge: 'bottom', start: 0.6, amount: 0.7 });
      type.caption(f, frame, W / 2, H * 0.88, copy('face'), { at: startOf('face') + Math.round(0.6 * fps), until: startOf('face') + framesOf('face') - Math.round(0.2 * fps), role: 'title', size: H * 0.064, mat: mc.MAT.ink });
    },
  },
  ranks: {
    look,
    post,
    subject: () => [0.5, 0.5, 6],
    draw: (f, frame) => {
      const k = local('ranks', frame);
      const cam = ranksCam(frame);
      drawArmy(f, cam, lightAt(1 - 0.4 * k));
      mc.haze(f, { start: 4, density: 0.022 });
      const soft = 1 - mc.ease.inOut(mc.clamp01(k / 0.45));
      if (soft > 0) mc.defocus(f, { focus: mc.distance(cam.pos, HEAD) - 0.09, aperture: 2.2 * soft, max: 8 });
      mc.graduate(f, { edge: 'bottom', start: 0.55, amount: 0.75 });
      type.caption(f, frame, W / 2, H * 0.88, copy('ranks'), { at: startOf('ranks') + Math.round(0.35 * framesOf('ranks')), role: 'title', size: H * 0.064, mat: mc.MAT.ink });
    },
  },
  line: {
    look,
    post: flat,
    brand: paper,
    subject: () => [0.5, 0.42, 0.5],
    overlay: (ctx, frame) => {
      const k = local('line', frame);
      const cell = H * 0.22 * (1 + 0.05 * mc.ease.inOut(k));
      const x0 = W / 2 - ((GRID.cols - 1) / 2) * cell * 0.82;
      const y0 = H * 0.42 - ((GRID.rows - 1) / 2) * cell * 1.08;
      for (let r = 0; r < GRID.rows; r += 1) {
        for (let c = 0; c < GRID.cols; c += 1) {
          const n = r * GRID.cols + c;
          const p = MOULDS[n % 8];
          const map = (u, v) => [x0 + c * cell * 0.82 + u * cell * 0.2, y0 + r * cell * 1.08 - v * cell * 0.34];
          const t = mc.clamp01((k + 0.14 - 0.04 * (n % 8) - 0.012 * n) / 0.45);
          inkStrokes(ctx, faceStrokes({ ...p, curl: p.curl * (0.85 + 0.3 * mc.hash(n, 9, 1)) }), map, t, { width: H * 0.0022, head: H * 0.003 });
        }
      }
    },
    draw: (f, frame) => {
      type.caption(f, frame, W / 2, H * 0.88, copy('line'), { at: startOf('line') + Math.round(0.3 * framesOf('line')), role: 'title', size: H * 0.064, mat: mc.MAT.ink });
    },
  },
};

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });
film.fonts = fonts;

export { spec, direction };
export default film;
