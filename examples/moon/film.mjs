import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { nodeCanvas } from 'matchcut/node';

await nodeCanvas();

const concept = JSON.parse(readFileSync(new URL('./concept.json', import.meta.url), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({ name: 'moon', colors: { bg: '#04050a', ink: '#f1ede4', primary: '#7c8cff', accent: '#ffb24a', danger: '#ff4b1f' } });
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const R = 1.2;
const ORIGIN = [0, 0, 0];

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const cam = (id, extra = {}) => mc.shotMove(direction.moves[id], { target: ORIGIN, start: startOf(id), frames: framesOf(id), seed: direction.seed + startOf(id), screen: H, ...extra });

const pieces = mc.fragments(9000, { radius: R, seed: 11 + (direction.seed % 7), depth: 0.35 });
const blastAt = startOf('blast');
const boom = (frame) => Math.max(0, (frame - blastAt) / (fps * 4.5));
const spin = (frame) => [0.1, frame * 0.004, 0];
const sun = [-0.8, 0.35, -0.5];

const sky = (f, c, frame, streak = 0) => mc.stars(f, c, frame, { count: 900, gain: 0.8, streak, seed: 5 });

const moonShot = (id, draw, extra) => {
  const c = cam(id, extra);
  return {
    look: { look: 'smooth' },
    post: { bloom: 0.9, vignette: 0.5, grain: 0.05 },
    subject: (frame) => mc.onScreen(c(frame), ORIGIN, R, W, H),
    draw: (f, frame) => draw(f, frame, c(frame)),
  };
};

const exploded = (f, frame, c) => {
  const t = boom(frame);
  mc.flare(f, c, ORIGIN, R * 0.55 * Math.max(0, 1 - t * 1.6), 1.8 * Math.max(0, 1 - t * 1.3));
  mc.debris(f, c, pieces, { progress: t, rotation: spin(blastAt), sun, force: 2.6, heat: 1.3, spin: 1.8, size: (R * 1.8) / Math.sqrt(9000) });
  mc.shockRing(f, c, { radius: R * 1.1 + t * 9, gain: 1.6 * Math.max(0, 1 - t) ** 1.4, width: 0.05 + t * 0.25, tilt: [0.32, 0, 0.12], seed: 7 });
};

const lineMask = mc.maskFromText(concept.beats.at(-1).copy, { size: 160, weight: 700 });
const lineFrom = mc.scatterPoints(2600, 9, [0, 0, 6], 21);
const lineTo = mc.pointsFromMask(lineMask, 2600, { width: 9.9, center: [0, 0, 0], seed: 4 });
const gather = mc.pair(lineFrom, lineTo, { spread: 0.25, seed: 3, mat: mc.MAT.ink, size: 0.028 });

const shots = {
  still: moonShot('still', (f, frame, c) => {
    sky(f, c, frame);
    mc.rock(f, c, { radius: R, spin: spin(frame), sun, seed: 11 });
  }, { distance: 4.6 }),
  crack: moonShot('crack', (f, frame, c) => {
    const k = mc.clamp01((frame - startOf('crack')) / framesOf('crack'));
    sky(f, c, frame);
    mc.rock(f, c, { radius: R, spin: spin(frame), sun, seed: 11, cracks: 0.18 + 0.6 * mc.ease.inOut(k), heat: 1.2 + 1.2 * k });
    mc.flare(f, c, ORIGIN, R * 1.05, 0.25 * k * k, mc.MAT.danger);
  }, { distance: 3.8 }),
  blast: moonShot('blast', (f, frame, c) => {
    sky(f, c, frame);
    exploded(f, frame, c);
  }, { distance: 7 }),
  ride: {
    look: { look: 'smooth' },
    post: { bloom: 1, vignette: 0.55, grain: 0.05 },
    subject: (frame) => mc.onScreen(ride(frame), ORIGIN, R * 0.5, W, H),
    draw: (f, frame) => {
      const c = ride(frame);
      sky(f, c, frame, 0.6);
      exploded(f, frame, c);
    },
  },
  ring: moonShot('ring', (f, frame, c) => {
    sky(f, c, frame);
    exploded(f, frame, c);
  }, { distance: 15, lift: 4 }),
  line: {
    look: { look: 'smooth' },
    post: { bloom: 0.8, vignette: 0.5, grain: 0.05 },
    subject: () => [0.5, 0.5, 0.3],
    draw: (f, frame) => {
      const s0 = startOf('line');
      const k = mc.clamp01((frame - s0) / (framesOf('line') * 0.7));
      const c = mc.aim([0, 0.1, -7.5 + 0.6 * mc.ease.out(k)], [0, 0, 0], { focal: (mc.FOCAL_50MM_1080 * H) / 1080 });
      sky(f, c, frame);
      mc.swarm(f, c, gather, { progress: mc.ease.inOut(k), frame, curl: 0.6, gain: 1.1, trail: 0.4 });
      const read = mc.clamp01((frame - s0 - framesOf('line') * 0.62) / 10);
      if (read > 0) mc.text(f, W / 2, H * 0.5, concept.beats.at(-1).copy, { role: 'display', align: 'center', alpha: read, mat: mc.MAT.ink });
    },
  },
};

const ride = (() => {
  const s0 = startOf('ride');
  const n = framesOf('ride');
  const side = direction.seed % 2 ? 1 : -1;
  return (frame) => {
    const k = mc.clamp01((frame - s0) / n);
    const e = mc.ease.out(k);
    const pos = [side * (0.9 + 2.2 * e), 0.35 + 0.6 * e, -(2.3 + 4.2 * e)];
    return mc.aim(pos, [side * -0.4 * e, 0, 0], { roll: side * (0.08 - 0.14 * e), focal: ((mc.FOCAL_50MM_1080 * H) / 1080) * 0.8 });
  };
})();

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });

export { spec, direction };
export default film;
