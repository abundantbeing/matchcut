import * as mc from 'matchcut';

export const createFilm = (film, brandInput) => {
  const spec = { ...film, brand: mc.mergeBrand(brandInput) };
  const brand = spec.brand;
  const format = mc.FORMATS[spec.format];
  const W = format.width;
  const H = format.height;
  const safe = mc.safeRect(format, spec.platforms);
  const copyOf = (id) => spec.beats.find((b) => b.id === id)?.copy ?? '';
  const beatOf = (id) => spec.beats.find((b) => b.id === id);
  const startOf = (id) => mc.toFrames(spec, beatOf(id).start);
  const framesOf = (id) => mc.toFrames(spec, beatOf(id).duration);

  const once = (make) => {
    let value;
    return () => (value ??= make());
  };

  const layout = {
    name: { center: [0, 1.4, -0.6], width: 7.5 },
    planet: { center: [0, -11, 12], radius: 6 },
  };
  const nameMask = once(() => mc.maskFromText(brand.name, { font: '"Space Mono"', size: 200, padding: 8 }));
  const nameParticles = once(() =>
    mc.pair(mc.scatterPoints(2600, 9, [0, 1, 2]), mc.pointsFromMask(nameMask(), 2600, { width: layout.name.width, center: layout.name.center, depth: 0.25 }), { spread: 0.45, mat: mc.MAT.brand }),
  );
  const hero = mc.scene([
    { sdf: mc.torus(1.25, 0.34), mat: mc.MAT.brand, bounds: { center: [0, 0, 0], radius: 1.7 } },
    { sdf: mc.box([0.55, 0.55, 0.55], 0.1), mat: mc.MAT.accent, bounds: { center: [0, 0, 0], radius: 1 } },
  ]);
  const spinning = (frame) => {
    const a = frame * 0.03;
    return (p) => hero(mc.rotateY(mc.rotateX(p, a * 0.7), a));
  };
  const shardPoints = once(() => mc.scatterPoints(420, 0.6, [0, 0, 0], 4));

  const camera = mc.sequence([
    { from: startOf('cover'), move: mc.push({ cam: mc.aim([0, 1.3, -8], [0, 1, 0]), start: startOf('cover'), duration: framesOf('cover'), distance: 0.8 }) },
    { from: startOf('reveal'), move: mc.orbitAround({ target: [0, 1, 0], start: startOf('reveal'), speed: 0.006, radius: [10, 7.5], height: 1.6, phase: -0.35 }), blend: 0 },
    { from: startOf('feature'), move: mc.dolly({ from: mc.aim([-1.8, 1.2, -6.5], [0, 0, 0]), to: mc.aim([1.4, 0.4, -4.2], [0, 0, 0]), start: startOf('feature'), duration: framesOf('feature') }), blend: 0 },
    { from: startOf('proof'), move: mc.fall({ target: [0, 1, 14], start: startOf('proof'), duration: framesOf('proof'), high: 26, low: 9, back: 12 }), blend: 0 },
    { from: startOf('cta'), move: mc.dolly({ from: mc.aim([0, 0.8, -5.5], [0, 1, 0]), to: mc.aim([0, 2.4, -9.5], [0, 1, 0]), start: startOf('cta'), duration: framesOf('cta') }), blend: 0 },
  ]);

  const line = (f, text, y, size, mat = mc.MAT.ink, alpha = 1) => mc.label(f, W / 2, y, text, { size, mat, align: 'center', alpha });
  const lowerThird = safe.y + safe.h - 90;

  const shots = {
    cover(f, b, frame) {
      mc.stars(f, b, frame, { gain: 0.5 });
      mc.floorGrid(f, b, { y: -0.6 });
      mc.extrude(f, b, nameMask(), { width: 9, depth: 0.8, center: [0, 1, 0], rotation: [0, 0.18, 0], gain: 1.3 });
    },
    hook(f, b, frame, at) {
      mc.tunnel(f, { travel: at.local * 0.05, shape: 'rect', aspect: W / H, twist: 0.15, gain: 1.4 });
      line(f, mc.decode(copyOf('hook'), { frame, start: startOf('hook') + 4, duration: 26 }), H / 2, 64);
    },
    reveal(f, b, frame, at) {
      mc.stars(f, b, frame, { gain: 0.4 });
      mc.planet(f, b, { center: layout.planet.center, radius: layout.planet.radius, spin: frame * 0.004, landFraction: 0.32 });
      mc.swarm(f, b, nameParticles(), { progress: mc.ease.out(mc.clamp01(at.local / 70)), frame });
      line(f, copyOf('reveal'), lowerThird, 40, mc.MAT.ink, mc.clamp01((at.local - 60) / 12));
    },
    feature(f, b, frame, at) {
      mc.floorGrid(f, b, { y: -1.6 });
      mc.march(f, b, spinning(frame));
      mc.shards(f, b, shardPoints(), { progress: mc.clamp01(at.local / 40), force: 5, mat: mc.MAT.accent });
      line(f, copyOf('feature'), lowerThird, 40, mc.MAT.ink, mc.clamp01((at.local - 8) / 10));
      line(f, lookAt(frame).look, safe.y + 90, 30, mc.MAT.accent, mc.clamp01((at.local - 8) / 10));
      mc.disperse(f, mc.clamp01((at.local - (at.frames - 14)) / 14), { swirl: 0.8 });
    },
    proof(f, b, frame, at) {
      mc.city(f, b, { seed: 7, maxHeight: 5, windows: 0.5 });
      line(f, copyOf('proof'), safe.y + 120, 40, mc.MAT.ink, mc.clamp01((at.local - 20) / 10));
    },
    cta(f, b, frame, at) {
      mc.stars(f, b, frame, { gain: 0.6 });
      mc.floorGrid(f, b, { y: -0.6 });
      mc.extrude(f, b, nameMask(), { width: 6, depth: 0.5, center: [0, 1.3, 0], reveal: mc.ease.out(mc.clamp01(at.local / 24)) });
      line(f, copyOf('cta'), H * 0.68, 44, mc.MAT.ink, mc.clamp01((at.local - 20) / 10));
      line(f, spec.url, H * 0.68 + 64, 30, mc.MAT.accent, mc.clamp01((at.local - 28) / 10));
    },
  };

  const lookOf = (beat) => (typeof beat.look === 'string' ? { look: beat.look } : beat.look);
  const tour = ['ascii', 'dither', 'halftone', 'pixel', 'lines', 'smooth'];
  const lookAt = (frame) => {
    const at = mc.beatAt(spec, frame);
    if (at.beat.id !== 'feature') return lookOf(at.beat);
    return { look: tour[Math.min(tour.length - 1, Math.floor((at.local / at.frames) * tour.length))] };
  };

  const scene = {
    width: W,
    height: H,
    fps: spec.fps,
    frames: mc.totalFrames(spec),
    brand,
    look: lookAt,
    post: (frame) => {
      const at = mc.beatAt(spec, frame);
      const hit = at.beat.hero && at.local < 4 ? (4 - at.local) / 4 : 0;
      return { grain: 0.05, vignette: 0.4, bloom: (lookAt(frame).look === 'smooth' ? 0.9 : 0.35) + hit * 1.2 };
    },
    draw(f, frame) {
      const at = mc.beatAt(spec, frame);
      const b = mc.basis(camera(frame), f.width, f.height);
      const shot = shots[at.beat.id];
      if (!shot) throw new Error(`No shot for beat "${at.beat.id}". Add shots.${at.beat.id} in shots.mjs.`);
      shot(f, b, frame, at);
    },
  };
  return { spec, scene, camera, layout, nameMask };
};
