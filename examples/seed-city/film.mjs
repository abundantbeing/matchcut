import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { nodeCanvas } from 'matchcut/node';

await nodeCanvas();

const concept = JSON.parse(readFileSync(new URL('./concept.json', import.meta.url), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({ name: 'seed', colors: { bg: '#0b0a08', ink: '#f4ead2', primary: '#e8b04a', accent: '#7fe0c4', danger: '#ff5f3a' } });
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const ORIGIN = [0, 0, 0];
const LENS = (mc.FOCAL_50MM_1080 * H) / 1080;

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const local = (id, frame) => mc.clamp01((frame - startOf(id)) / framesOf(id));
const cam = (id, extra = {}) => mc.shotMove(direction.moves[id], { target: ORIGIN, start: startOf(id), frames: framesOf(id), seed: direction.seed + startOf(id), screen: H, ...extra });

const look = { look: 'dither' };
const post = { bloom: 0.5, vignette: 0.45, grain: 0.04 };
const sun = [-0.6, 0.7, -0.4];

const rootsAt = startOf('roots');
const riseAt = startOf('rise');
const reach = (frame) => {
  const roots = mc.clamp01((frame - rootsAt) / framesOf('roots'));
  const grow = mc.clamp01((frame - riseAt) / (fps * 5));
  const burst = mc.ease.expoOut(mc.clamp01((frame - rootsAt) / 5));
  return 0.6 + 5 * burst + 5 * mc.ease.inOut(roots) + 20 * mc.ease.out(grow);
};
const lift = (frame) => mc.ease.expoOut(mc.clamp01((frame - riseAt) / (fps * 0.7)));
const tower = (bx, bz) => {
  const d2 = bx * bx + bz * bz;
  const r = mc.hash(bx, bz, 17 + (direction.seed % 5));
  return (0.4 + r ** 3 * 11) * (0.3 + Math.exp(-d2 / 140));
};
const townAt = (frame) => {
  const R = reach(frame);
  const up = lift(frame);
  return (bx, bz) => {
    const d = Math.hypot(bx, bz);
    const grown = mc.clamp01((R - d) / 3);
    if (grown <= 0) return 0;
    return Math.max(0.04, tower(bx, bz) * grown * (0.04 + 0.96 * up));
  };
};
const hotAt = (frame) => (bx, bz) => {
  const edge = Math.exp(-(((reach(frame) - Math.hypot(bx, bz)) / 1.2) ** 2));
  return edge > 0.2 ? edge * 0.45 * (1 - lift(frame) * 0.6) : 0;
};

const veins = (f, c, frame) => {
  const R = reach(frame);
  const b = mc.basis(c, f.width, f.height);
  const lim = Math.ceil(R);
  for (let i = -lim; i <= lim; i += 1) {
    const span = Math.sqrt(Math.max(0, R * R - i * i));
    for (const axis of [0, 1]) {
      const wobble = mc.hash(i, axis, 5) * 0.8;
      for (let t = -span; t <= span; t += 0.09) {
        const p = axis ? [i, 0.02, t] : [t, 0.02, i];
        const s = mc.project(b, p);
        if (!s) continue;
        const d = Math.hypot(p[0], p[2]);
        const front = Math.exp(-(((R - d) / 0.9) ** 2));
        const lum = (0.28 + wobble * 0.2) * (1 - d / (R + 6)) + front * 0.9;
        mc.blob(f, s[0], s[1], Math.max(1.1, mc.projectedSize(b, 0.05 + front * 0.06, s[2])), lum, front > 0.4 ? mc.MAT.accent : mc.MAT.brand);
      }
    }
  }
};

const ground = (f, c, frame) => {
  mc.floorGrid(f, c, { spacing: 1, gain: 0.32 + 0.4 * mc.clamp01((frame - rootsAt) / 20), fade: 0.03, major: 6 });
};
const town = (f, c, frame) => {
  mc.city(f, c, { size: 64, heightAt: townAt(frame), hot: hotAt(frame), sun, windows: 0.75, fog: 0.02 });
};
const kernel = (f, c, frame, gain = 1) => {
  const pop = Math.exp(-(((frame - rootsAt) / 4) ** 2));
  mc.flare(f, c, [0, 0.15, 0], 0.18 + 0.5 * pop, gain * (0.9 + 0.1 * Math.sin(frame * 0.4) + 0.8 * pop), mc.MAT.accent);
};

const shot = (id, extra, draw, radius = () => 1) => {
  const c = cam(id, extra);
  return {
    look,
    post,
    subject: (frame) => mc.onScreen(c(frame), ORIGIN, radius(frame), W, H),
    draw: (f, frame) => draw(f, frame, c(frame)),
  };
};

const sprawl = (() => {
  const s0 = startOf('sprawl');
  const n = framesOf('sprawl');
  const side = direction.seed % 2 ? 1 : -1;
  return (frame) => {
    const k = mc.clamp01((frame - s0) / n);
    const z = -20 + 18 * mc.ease.inOut(k);
    return mc.aim([side * 3, 15 - 3 * k, z], [side * -2, 4, z + 14], { focal: LENS * 0.8, roll: side * 0.08 });
  };
})();

const shots = {
  seed: shot('seed', { distance: 5, lift: 1.4 }, (f, frame, c) => {
    ground(f, c, frame);
    kernel(f, c, frame);
  }, () => 0.3),
  roots: shot('roots', { distance: 12, lift: 7 }, (f, frame, c) => {
    ground(f, c, frame);
    veins(f, c, frame);
    kernel(f, c, frame, 0.8);
  }, (frame) => reach(frame) * 0.5),
  rise: shot('rise', { distance: 24, lift: 6 }, (f, frame, c) => {
    ground(f, c, frame);
    town(f, c, frame);
  }, (frame) => reach(frame) * 0.4),
  sprawl: {
    look,
    post,
    subject: (frame) => mc.onScreen(sprawl(frame), [0, 3, 0], 6, W, H),
    draw: (f, frame) => {
      const c = sprawl(frame);
      ground(f, c, frame);
      town(f, c, frame);
    },
  },
  skyline: shot('skyline', { distance: 46, lift: 20 }, (f, frame, c) => {
    ground(f, c, frame);
    town(f, c, frame);
  }, () => 14),
  line: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.3],
    draw: (f, frame) => {
      const k = local('line', frame);
      const c = mc.aim([0, 70 + 30 * mc.ease.out(k), -8], ORIGIN, { focal: LENS });
      town(f, c, frame);
      const read = mc.clamp01((frame - startOf('line') - 8) / 12);
      mc.text(f, W / 2, H * 0.5, concept.beats.at(-1).copy, { role: 'display', align: 'center', alpha: read, mat: mc.MAT.ink, knockout: 0.9 });
    },
  },
};

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });

export { spec, direction };
export default film;
