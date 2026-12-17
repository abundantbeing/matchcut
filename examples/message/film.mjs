import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { nodeCanvas } from 'matchcut/node';

await nodeCanvas();

const concept = JSON.parse(readFileSync(new URL('./concept.json', import.meta.url), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({ name: 'message', colors: { bg: '#020806', ink: '#dcfff0', primary: '#2fd68f', accent: '#f4ff6a', danger: '#ff5a6a' } });
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const LENS = (mc.FOCAL_50MM_1080 * H) / 1080;
const copy = (id) => concept.beats.find((b) => b.id === id).copy;

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const local = (id, frame) => mc.clamp01((frame - startOf(id)) / framesOf(id));

const look = { look: 'ascii', edge: 2, cell: Math.round((13 * H) / 1080), floor: 0.09 };
const post = { bloom: 0.6, vignette: 0.4, grain: 0.03 };

const R = 1.6;
const sun = [-0.7, 0.4, -0.6];
const spin = 0.5 + (direction.seed % 7) * 0.4;
const dirOf = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), -Math.cos(lat) * Math.cos(lon)];
const A = dirOf(0.35, -0.9);
const B = dirOf(-0.15, 1.0);
const slerp = (a, b, t) => {
  const d = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const s = Math.sin(d);
  const p = Math.sin((1 - t) * d) / s;
  const q = Math.sin(t * d) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
};
const arcAt = (t) => mc.scale(slerp(A, B, t), R * (1.02 + 0.55 * Math.sin(Math.PI * t)));

const textCam = mc.aim([0, 0, -6], [0, 0, 0], { focal: LENS });
const words = (text, seedN, width = 5) => mc.pointsFromMask(mc.maskFromText(text, { size: 160, weight: 700 }), 2200, { width, center: [0, 0, 0], seed: seedN, depth: 0.05 });
const sendFrom = words(copy('type'), 4);
const sendTo = Array.from({ length: sendFrom.length }, (_, k) => [mc.hash(k, 1, 9) * 0.06 - 0.03, mc.hash(k, 2, 9) * 0.06 - 0.03, 0]);
const collapse = mc.pair(sendFrom, sendTo, { spread: 0.15, seed: 3, mat: mc.MAT.ink, size: 0.03 });
const readTo = words(copy('read'), 6);
const bloomOut = mc.pair(sendTo, readTo, { spread: 0.3, seed: 5, mat: mc.MAT.ink, size: 0.03 });
const lineTo = words(copy('line'), 8, 8.8);
const regroup = mc.pair(readTo, lineTo, { spread: 0.4, seed: 7, mat: mc.MAT.ink, size: 0.03 });

const globeCam = (id, from, to) => (frame) => {
  const k = mc.ease.inOut(local(id, frame));
  const ang = from + (to - from) * k;
  return mc.aim(mc.orbit([0, 0, 0], 5.2 - 0.6 * k, ang, 1.2), [0, 0, 0], { focal: LENS });
};
const arcCam = globeCam('arc', -0.7, 0.4);
const landCam = (frame) => {
  const k = mc.ease.out(local('land', frame));
  const target = mc.scale(B, R * 0.6);
  return mc.aim(mc.add(mc.scale(B, 3.6 - 0.5 * k), [0, 0.9, 0]), target, { focal: LENS * 1.1 });
};

const head = (f, c, at, gain = 1) => mc.flare(f, c, at, 0.06, 1.6 * gain, mc.MAT.accent);
const trail = (f, c, upto) => {
  const b = mc.basis(c, f.width, f.height);
  const n = 160;
  for (let k = 0; k <= n; k += 1) {
    const t = (k / n) * upto;
    const s = mc.project(b, arcAt(t));
    if (!s) continue;
    const near = Math.exp(-((upto - t) / 0.12));
    mc.blob(f, s[0], s[1], Math.max(1.1, mc.projectedSize(b, 0.015 + 0.03 * near, s[2])), 0.35 + 0.65 * near, near > 0.5 ? mc.MAT.accent : mc.MAT.brand);
  }
};
const globe = (f, c) => mc.planet(f, c, { radius: R, spin, sun, seed: 7, graticule: 0.5, atmosphere: 0.6, lights: 0.8 });
const ripple = (f, c, k) => {
  if (k <= 0 || k >= 1) return;
  const b = mc.basis(c, f.width, f.height);
  const n = B;
  const u = mc.normalize(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [-n[2], 0, n[0]]);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  for (const lag of [0, 0.18]) {
    const kk = mc.clamp01(k - lag);
    const rr = 0.05 + 0.9 * mc.ease.out(kk);
    const gain = (1 - kk) ** 1.5;
    for (let i = 0; i < 260; i += 1) {
      const a = (i / 260) * Math.PI * 2;
      const off = mc.add(mc.scale(u, Math.cos(a) * rr), mc.scale(v, Math.sin(a) * rr));
      const p = mc.scale(mc.normalize(mc.add(mc.scale(n, R), off)), R * 1.01);
      const s = mc.project(b, p);
      if (!s) continue;
      mc.blob(f, s[0], s[1], Math.max(1.2, mc.projectedSize(b, 0.025, s[2])), gain, mc.MAT.accent);
    }
  }
};

const center = (frame) => [0.5, 0.5, 0.25];

const shots = {
  type: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.18],
    draw: (f, frame) => {
      const text = copy('type');
      const n = Math.min(text.length, Math.floor(Math.max(0, frame - 10) / 4));
      const shown = text.slice(0, n);
      const blink = Math.floor(frame / 12) % 2 === 0 || n < text.length;
      mc.text(f, W / 2, H * 0.5, shown + (blink ? '_' : ' '), { role: 'display', align: 'center', mat: mc.MAT.ink });
    },
  },
  send: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.18],
    draw: (f, frame) => {
      const k = local('send', frame);
      const c = textCam;
      mc.swarm(f, c, collapse, { progress: mc.ease.out(Math.min(1, k * 1.5)), frame, curl: 0.35, gain: 1.6, trail: 0.7 });
      head(f, c, [0, 0, 0], 0.5 + 1.5 * mc.ease.in(k));
    },
  },
  arc: {
    look,
    post,
    subject: (frame) => mc.onScreen(arcCam(frame), arcAt(mc.ease.inOut(local('arc', frame)) * 0.92), 0.2, W, H),
    draw: (f, frame) => {
      const c = arcCam(frame);
      const t = mc.ease.inOut(local('arc', frame)) * 0.92;
      mc.stars(f, c, frame, { count: 500, gain: 0.5, seed: 4 });
      globe(f, c);
      trail(f, c, t);
      head(f, c, arcAt(t));
    },
  },
  land: {
    look,
    post,
    subject: (frame) => mc.onScreen(landCam(frame), mc.scale(B, R), 0.3, W, H),
    draw: (f, frame) => {
      const c = landCam(frame);
      const k = local('land', frame);
      const t = Math.min(1, 0.92 + 0.08 * Math.min(1, k * 6));
      mc.stars(f, c, frame, { count: 500, gain: 0.5, seed: 4 });
      globe(f, c);
      trail(f, c, t);
      if (k < 0.2) head(f, c, arcAt(t), 1 - k * 4);
      ripple(f, c, (k - 0.12) / 0.8);
    },
  },
  read: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.18],
    draw: (f, frame) => {
      const k = local('read', frame);
      mc.swarm(f, textCam, bloomOut, { progress: mc.ease.expoOut(Math.min(1, k * 2.2)), frame, curl: 0.5, gain: 1.6, trail: 0.4 });
      if (k < 0.25) head(f, textCam, [0, 0, 0], 1.6 * (1 - k * 4));
    },
  },
  line: {
    look,
    post,
    subject: center,
    draw: (f, frame) => {
      const k = local('line', frame);
      mc.swarm(f, textCam, regroup, { progress: mc.ease.out(Math.min(1, k * 2)), frame, curl: 3.2, gain: 1.6 * (1 - mc.clamp01((k - 0.5) / 0.15)), trail: 0.8, mode: 'blob' });
      head(f, textCam, [0, 0, 0], 1.4 * Math.exp(-(((frame - startOf('line')) / 5) ** 2)));
      const read = mc.clamp01((k - 0.45) / 0.15);
      if (read > 0) mc.text(f, W / 2, H * 0.5, copy('line'), { role: 'display', align: 'center', alpha: read, mat: mc.MAT.ink });
    },
  },
};

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });

export { spec, direction };
export default film;
