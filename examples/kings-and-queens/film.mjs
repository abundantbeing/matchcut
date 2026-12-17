import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { fontsource, nodeCanvas, useFonts } from 'matchcut/node';

await nodeCanvas();
const here = import.meta.url;
const fonts = await useFonts([fontsource('@fontsource/cormorant-garamond', { weight: 600, from: here })]);

const concept = JSON.parse(readFileSync(new URL('./concept.json', here), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({
  name: 'Kings & Queens',
  colors: { bg: '#040507', ink: '#ece7de', primary: '#7d8796', accent: '#f1b56a', danger: '#d9482b' },
  fonts: { display: 'Cormorant Garamond' },
});
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const type = mc.typeSystem({ fps, entrance: 'rise', duration: 0.9, stagger: 0.09, weight: 600, curve: 'expoOut' });

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const local = (id, frame) => mc.clamp01((frame - startOf(id)) / framesOf(id));
const copy = (id) => beat(id).copy;
const lens = (mm) => mc.focalForMm(mm, H);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

const corners = (profile) => profile.flatMap((p) => (p[2] ? [[p[0], p[1]], [p[0], p[1]]] : [[p[0], p[1]]]));
const turned = (profile, segments = 64) => mc.lathe(corners(profile), { segments });
const BASE = [
  [0.3, 0, 1], [0.3, 0.04, 1], [0.27, 0.06], [0.27, 0.085, 1], [0.21, 0.11], [0.19, 0.135, 1],
];
const kingMesh = mc.mergeMeshes([
  { mesh: turned([...BASE, [0.13, 0.2], [0.1, 0.45], [0.095, 0.585, 1], [0.165, 0.6, 1], [0.165, 0.63, 1], [0.11, 0.65, 1], [0.12, 0.7], [0.18, 0.82, 1], [0.185, 0.85, 1], [0.13, 0.87], [0.07, 0.9, 1], [0, 0.91]]) },
  { mesh: mc.boxMesh([0.05, 0.2, 0.05], [0, 1.0, 0]) },
  { mesh: mc.boxMesh([0.16, 0.05, 0.05], [0, 1.03, 0]) },
]);
const coronet = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * Math.PI * 2;
  return { mesh: mc.sphereMesh(0.019, { segments: 12, rings: 6 }), at: [Math.cos(a) * 0.18, 0.875, Math.sin(a) * 0.18] };
});
const queenMesh = mc.mergeMeshes([
  { mesh: turned([...BASE, [0.13, 0.2], [0.095, 0.47], [0.09, 0.585, 1], [0.16, 0.6, 1], [0.16, 0.625, 1], [0.1, 0.645, 1], [0.11, 0.7], [0.19, 0.86, 1], [0.13, 0.875], [0.06, 0.9, 1], [0, 0.91]]) },
  ...coronet,
  { mesh: mc.sphereMesh(0.06, { segments: 24, rings: 12 }), at: [0, 0.965, 0] },
]);
const bishopMesh = mc.mergeMeshes([
  { mesh: turned([...BASE, [0.12, 0.2], [0.085, 0.42], [0.08, 0.5, 1], [0.14, 0.515, 1], [0.14, 0.54, 1], [0.08, 0.56, 1], [0.1, 0.6], [0.12, 0.66], [0.11, 0.72], [0.07, 0.78], [0.02, 0.8], [0, 0.8]]) },
  { mesh: mc.sphereMesh(0.03, { segments: 16, rings: 8 }), at: [0, 0.825, 0] },
]);
const battlements = Array.from({ length: 6 }, (_, k) => {
  const a = (k / 6) * Math.PI * 2;
  return { mesh: mc.boxMesh([0.07, 0.07, 0.07], [Math.cos(a) * 0.15, 0.66, Math.sin(a) * 0.15]) };
});
const rookMesh = mc.mergeMeshes([
  { mesh: turned([...BASE, [0.15, 0.2], [0.14, 0.52], [0.15, 0.55, 1], [0.19, 0.58, 1], [0.19, 0.63, 1], [0.12, 0.63, 1], [0.12, 0.6], [0, 0.6]]) },
  ...battlements,
]);
const pawnMesh = mc.mergeMeshes([
  { mesh: turned([[0.26, 0, 1], [0.26, 0.035, 1], [0.23, 0.055], [0.23, 0.075, 1], [0.16, 0.1], [0.11, 0.2], [0.085, 0.3, 1], [0.13, 0.31, 1], [0.13, 0.33, 1], [0.08, 0.345, 1], [0, 0.35]], 48) },
  { mesh: mc.sphereMesh(0.1, { segments: 32, rings: 14 }), at: [0, 0.43, 0] },
]);
const farPawn = mc.mergeMeshes([
  { mesh: turned([[0.26, 0, 1], [0.26, 0.035, 1], [0.16, 0.1], [0.085, 0.3, 1], [0.13, 0.32, 1], [0.08, 0.345, 1], [0, 0.35]], 20) },
  { mesh: mc.sphereMesh(0.1, { segments: 12, rings: 6 }), at: [0, 0.43, 0] },
]);

const SCALE = 4;
const SQ = 3;
const KING = [1.5, 0, 0];
const QUEEN = [-1.5, 0, 0];
const crossTop = mc.add(KING, [0, 1.1 * SCALE, 0]);
const ballTop = mc.add(QUEEN, [0, 1.0 * SCALE, 0]);
const SUN = [0, 22, 160];

const board = (() => {
  const light = { pos: [], idx: [] };
  const dark = { pos: [], idx: [] };
  for (let i = -12; i < 12; i += 1) {
    for (let j = -10; j < 30; j += 1) {
      const t = (i + j) % 2 === 0 ? dark : light;
      const x0 = i * SQ;
      const z0 = j * SQ;
      const b = t.pos.length / 3;
      t.pos.push(x0, 0, z0, x0 + SQ, 0, z0, x0 + SQ, 0, z0 + SQ, x0, 0, z0 + SQ);
      t.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  return { light: mc.meshFrom(light.pos, light.idx, { normalize: false }), dark: mc.meshFrom(dark.pos, dark.idx, { normalize: false }) };
})();

const BACK = [
  { mesh: rookMesh, x: -10.5 }, { mesh: bishopMesh, x: -4.5 }, { mesh: rookMesh, x: 10.5 },
];
const FRONT = Array.from({ length: 8 }, (_, k) => [-10.5 + k * SQ, 0, k === 3 || k === 4 ? -9 : -3]);
const FAR = [];
for (const z of [16.5, 19.5, 31.5, 34.5]) for (let k = 0; k < 8; k += 1) FAR.push([-10.5 + k * SQ, 0, z]);

const lightFrom = (sun) => {
  const d = mc.normalize(sun);
  return { key: mc.normalize([d[0] * 0.6, 0.6, d[2] * 0.6]), keyGain: 0.3, back: mc.normalize([d[0], 0.2, d[2]]), backGain: 2.3, ambient: 0.03, specular: 0.8, fog: 0.012 };
};
const FALL_SUN = [-152, 39, -37];
const LIGHT = lightFrom(SUN);
const FALL_LIGHT = { ...lightFrom(FALL_SUN), back: mc.normalize([-0.75, 0.6, 0.3]), backGain: 3.2, keyGain: 0.45 };

const kingPose = (tilt = 0) => {
  const rotate = [tilt, 0, 0];
  const pivot = [0, 0, 0.3];
  const swung = mc.posePoint({ rotate, scale: SCALE }, pivot);
  return { at: mc.add(KING, mc.sub(mc.scale(pivot, SCALE), swung)), rotate, scale: SCALE };
};

const motes = Array.from({ length: 1400 }, (_, k) => [(mc.hash(k, 3, 1) - 0.5) * 30, mc.hash(k, 3, 2) * 9, -12 + mc.hash(k, 3, 3) * 40]);
const drawMotes = (f, cam, frame, sun, gain = 1) => {
  const b = mc.basis(cam, f.width, f.height);
  const t = frame / fps;
  for (let k = 0; k < motes.length; k += 1) {
    const p = [motes[k][0] + Math.sin(t * 0.25 + k) * 0.2 + t * 0.05, motes[k][1] + Math.sin(t * 0.19 + k * 1.3) * 0.15, motes[k][2]];
    const s = mc.project(b, p);
    if (!s || s[2] < 0.4) continue;
    const toSun = mc.clamp01(0.35 + 0.65 * mc.dot(mc.normalize(mc.sub(sun, cam.pos)), mc.normalize(mc.sub(p, cam.pos))) ** 24);
    const near = Math.min(4, 0.8 / s[2]);
    mc.blob(f, s[0], s[1], Math.max(0.7, mc.projectedSize(b, 0.016, s[2]) * (1 + near)), (0.06 + 0.5 * toSun) * gain / (1 + near * 1.5), mc.MAT.accent);
  }
};

const drawWorld = (f, cam, frame, o = {}) => {
  const sun = o.sun ?? SUN;
  const light = o.light ?? LIGHT;
  const boardLight = { ...light, specular: 1.4 };
  mc.flare(f, cam, sun, o.sunSize ?? 9, 1.3, mc.MAT.accent);
  mc.drawMesh(f, cam, board.dark, { mat: mc.MAT.deep, light: boardLight, gain: 0.3 });
  mc.drawMesh(f, cam, board.light, { mat: mc.MAT.ink, light: boardLight, gain: 0.34 });
  for (const p of FAR) {
    const dz = p[2] - cam.pos[2];
    if (dz > 4 && dz < 70) mc.drawMesh(f, cam, farPawn, { pose: { at: p, scale: SCALE }, mat: mc.MAT.ink, light, gain: 0.55 });
  }
  for (const at of FRONT) mc.drawMesh(f, cam, pawnMesh, { pose: { at, scale: SCALE }, mat: mc.MAT.deep, light, gain: 0.9 });
  for (const p of BACK) mc.drawMesh(f, cam, p.mesh, { pose: { at: [p.x, 0, 0], scale: SCALE }, mat: mc.MAT.deep, light, gain: 0.9 });
  mc.drawMesh(f, cam, queenMesh, { pose: { at: QUEEN, scale: SCALE }, mat: mc.MAT.ink, light, sweep: o.queenSweep, gain: 0.8 });
  mc.drawMesh(f, cam, kingMesh, { pose: kingPose(o.tilt ?? 0), mat: mc.MAT.deep, light, sweep: o.kingSweep, gain: 1 });
  drawMotes(f, cam, frame, sun, o.motes ?? 1);
};

const behind = (top, d, drift = [0, 0, 0]) => mc.add(mc.add(top, mc.scale(mc.normalize(mc.sub(top, SUN)), d)), drift);
const crownCam = (frame) => {
  const k = mc.ease.inOut(local('crown', frame));
  const pos = behind(crossTop, 3.4 - 0.3 * k, [-0.05 + 0.3 * k, -0.2, 0]);
  return mc.aim(pos, mc.add(crossTop, [0, -0.12, 0]), { focal: lens(85) });
};
const queenStart = behind(ballTop, 3.1, [0.25, -0.2, 0]);
const queenLook = mc.add(ballTop, [0, -0.12, 0]);
const courtEnd = [1.4, 4.4, -14.5];
const courtLook = [0, 3.1, 3];
const queenCam = (frame) => {
  const k = local('queen', frame);
  const pos = mix(queenStart, mc.add(queenStart, [0.35, -0.55, -1.6]), mc.ease.in(k) * 0.6 + k * 0.4);
  return mc.aim(pos, mix(queenLook, mc.add(queenLook, [0.1, -0.6, 0]), k), { focal: lens(85 - 20 * k) });
};
const queenEnd = queenCam(startOf('queen') + framesOf('queen'));
const courtCam = (frame) => {
  const k = local('court', frame);
  const u = 0.65 * mc.ease.out(k) + 0.35 * mc.ease.inOut(k);
  const pos = mix(queenEnd.pos, courtEnd, u);
  const look = mix(mc.add(queenLook, [0.1, -0.6, 0]), courtLook, mc.ease.inOut(Math.min(1, k * 1.2)));
  const push = mc.ease.in(mc.clamp01((k - 0.55) / 0.45));
  return mc.aim(mix(pos, [0, 3.5, -7.5], push), look, { focal: lens(65 - 20 * u + 10 * push) });
};

const fallPos = [8.8, 0.75, 2.6];
const fallLook = [1.5, 2.1, 2.3];
const HIT = Math.round(0.78 * fps);
const REST = Math.PI / 2 - 0.115;
const tiltAt = (frame) => {
  const t = frame - startOf('fall');
  if (t < 0) return 0;
  const u = mc.clamp01(t / HIT);
  const fall = 0.18 + (REST - 0.18) * u * u;
  if (u < 1) return fall;
  const after = (t - HIT) / fps;
  return REST - 0.06 * Math.exp(-after * 9) * Math.abs(Math.sin(after * 26));
};
const fallBase = (frame) => {
  const k = mc.clamp01((frame - startOf('fall')) / (framesOf('fall') + framesOf('line')));
  const u = mc.ease.inOut(mc.clamp01((k - 0.28) / 0.72));
  const pos = mix(fallPos, [3.6, 13.5, 2.3], u);
  const look = mix(fallLook, [0.7, 0.2, 2.3], mc.ease.inOut(mc.clamp01((k - 0.2) / 0.8)));
  return mc.aim(pos, look, { focal: lens(50 + 22 * u) });
};
const fallCam = (frame) => mc.shake(fallBase(frame), frame, startOf('fall') + HIT, 1.1, 18);

const dust = mc.cloudOf(Array.from({ length: 450 }, (_, k) => {
  const along = mc.hash(k, 8, 1);
  return [KING[0] + (mc.hash(k, 8, 2) - 0.5) * (0.6 + 1.4 * along), 0.04 + mc.hash(k, 8, 3) * 0.15, KING[2] + 0.6 + along * 4.2];
}));
const drawDust = (f, cam, frame) => {
  const t = (frame - startOf('fall') - HIT) / fps;
  if (t < 0) return;
  const u = mc.clamp01(t / 1.8);
  const pos = mc.scatterCloud(dust, u, { center: [KING[0], -2.2, KING[2] + 2.4], force: 1.6, swirl: 0.7, gravity: 0.35, spread: 0.8, delay: [0, 0, -1] });
  mc.drawCloud(f, cam, dust, { positions: pos, mat: mc.MAT.accent, emissive: true, gain: 0.24 * (1 - u) ** 1.5, size: 0.012, maxRadius: 1.6, light: { fog: 0.03 } });
};

const look = { look: 'smooth' };
const post = { bloom: 0.9, vignette: 0.6, grain: 0.035 };
const sweepX = (at, width, gain) => ({ axis: [1, 0, 0], at, width, gain });

const shots = {
  crown: {
    look,
    post,
    subject: (frame) => mc.onScreen(crownCam(frame), crossTop, 0.5, W, H),
    out: { glow: 0.3 },
    draw: (f, frame) => {
      const cam = crownCam(frame);
      drawWorld(f, cam, frame, { motes: 0.8 });
      mc.haze(f, { start: 6, density: 0.014 });
      mc.defocus(f, { focus: mc.distance(cam.pos, crossTop), aperture: 1.6, max: 6 });
      mc.graduate(f, { edge: 'bottom', start: 0.5, amount: 0.8 });
      type.caption(f, frame, W / 2, H * 0.8, copy('crown'), { at: startOf('crown') + Math.round(0.45 * fps), until: startOf('crown') + framesOf('crown') - Math.round(0.35 * fps), role: 'title', size: H * 0.085, mat: mc.MAT.ink });
    },
  },
  queen: {
    look,
    post,
    subject: (frame) => mc.onScreen(queenCam(frame), ballTop, 0.5, W, H),
    draw: (f, frame) => {
      const k = local('queen', frame);
      const cam = queenCam(frame);
      drawWorld(f, cam, frame, { motes: 0.8 + 0.2 * k, queenSweep: sweepX(QUEEN[0] - 1.4 + 2.8 * k, 0.5, 0.6) });
      mc.haze(f, { start: 6, density: 0.014 });
      mc.defocus(f, { focus: mc.distance(cam.pos, ballTop), aperture: 1.6, max: 6 });
      mc.graduate(f, { edge: 'bottom', start: 0.5, amount: 0.8 });
    },
  },
  court: {
    look,
    post,
    subject: (frame) => mc.onScreen(courtCam(frame), mc.add(QUEEN, [1.5, 2.2, 0]), 3, W, H),
    draw: (f, frame) => {
      const k = local('court', frame);
      const cam = courtCam(frame);
      drawWorld(f, cam, frame, { motes: 1, queenSweep: sweepX(QUEEN[0] + 1.4 + 9 * k, 0.5 + 1.5 * k, 0.6 - 0.3 * k), kingSweep: sweepX(KING[0] - 2 + 10 * k, 0.5 + 1.5 * k, 0.5) });
      mc.haze(f, { start: 6, density: 0.014 });
      const soft = 1 - mc.ease.inOut(mc.clamp01(k / 0.5));
      if (soft > 0) mc.defocus(f, { focus: mc.distance(cam.pos, ballTop), aperture: 1.6 * soft, max: 6 });
      mc.graduate(f, { edge: 'bottom', start: 0.5, amount: 0.8 * soft });
    },
  },
  fall: {
    look,
    post,
    subject: (frame) => mc.onScreen(fallCam(frame), mc.add(KING, [0, 1.2, 1.6]), 2, W, H),
    draw: (f, frame) => {
      const cam = fallCam(frame);
      drawWorld(f, cam, frame, { sun: FALL_SUN, sunSize: 16, light: FALL_LIGHT, tilt: tiltAt(frame), motes: 1 });
      drawDust(f, cam, frame);
      mc.haze(f, { start: 6, density: 0.014 });
    },
  },
  line: {
    look,
    post,
    subject: () => [0.5, 0.55, 0.5],
    draw: (f, frame) => {
      const k = local('line', frame);
      const cam = fallCam(frame);
      drawWorld(f, cam, frame, { sun: FALL_SUN, sunSize: 16, light: FALL_LIGHT, tilt: tiltAt(frame), motes: 1 - 0.4 * k });
      drawDust(f, cam, frame);
      mc.haze(f, { start: 6, density: 0.014 });
      mc.graduate(f, { edge: 'bottom', start: 0.55, amount: 0.8 * mc.ease.inOut(mc.clamp01(k * 1.6)) });
      type.caption(f, frame, W / 2, H * 0.84, copy('line'), { at: startOf('line') + Math.round(0.4 * framesOf('line')), role: 'title', size: H * 0.075, mat: mc.MAT.ink });
    },
  },
};

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });
film.fonts = fonts;

export { spec, direction };
export default film;
