import * as mc from 'matchcut';

const CUT_ANGLE = 0.44;
const WIPE = Math.PI / 2 + CUT_ANGLE;

const BRANDS = [
  { id: 'brand-a', name: 'kiln', look: { look: 'dither' }, colors: { bg: '#0d0705', ink: '#fff0e4', primary: '#ff6a3a', accent: '#ffc95c', danger: '#ff3d5a' } },
  { id: 'brand-b', name: 'fernhill', look: { look: 'ascii', edge: 2, cell: 13, floor: 0.09 }, colors: { bg: '#030d09', ink: '#e6fff2', primary: '#38d69b', accent: '#c8ff5a', danger: '#ff5a6a' } },
  { id: 'brand-c', name: 'orbit', look: { look: 'smooth' }, colors: { bg: '#eeece6', ink: '#14141c', primary: '#3355ff', accent: '#ff4d7d', danger: '#e0322f' } },
];

const LOOKS = [
  { id: 'ascii', name: 'ASCII', look: { look: 'ascii', edge: 2, cell: 13, floor: 0.09 } },
  { id: 'dither', name: 'DITHER', look: { look: 'dither' } },
  { id: 'halftone', name: 'HALFTONE', look: { look: 'halftone' } },
  { id: 'solid', name: '3D', look: { look: 'smooth' } },
];

const CHECKS = ['cover', 'black frames', 'holds', 'flashing', 'washes', 'edges', 'walls', 'loudness'];

const CODE = [
  "import * as mc from 'matchcut'",
  '',
  'const write = {',
  "  look: { look: 'ascii' },",
  '  draw(f, frame) {',
  '    mc.march(f, cam(frame), mark(frame))',
  "    mc.text(f, x, y, 'Write the film')",
  '  },',
  '}',
  '',
  'export default mc.filmEdit(film, shots)',
];

const cutMark = (gapAt) => {
  const n = [-Math.sin(CUT_ANGLE), Math.cos(CUT_ANGLE), 0];
  const d = [Math.cos(CUT_ANGLE), Math.sin(CUT_ANGLE), 0];
  const slab = mc.box([1.62, 1.02, 0.2], 0.09);
  const window = mc.transform(mc.box([1.3, 0.62, 0.08], 0.04), [0, 0, -0.2]);
  const screen = mc.transform(mc.box([1.3, 0.62, 0.02], 0.03), [0, 0, -0.12]);
  const hole = mc.box([0.075, 0.06, 0.3], 0.02);
  const holes = (p) => {
    if (Math.abs(p[1]) < 0.7) return Infinity;
    const k = Math.max(-4, Math.min(4, Math.round(p[0] / 0.33)));
    return hole([p[0] - k * 0.33, Math.abs(p[1]) - 0.83, p[2]]);
  };
  const body = (p) => Math.max(slab(p), -window(p), -holes(p));
  const seam = mc.capsule(mc.scale(d, -1.9), mc.scale(d, 1.9), 0.05);
  return (frame) => {
    const gap = gapAt(frame);
    const spin = [0.24 + 0.08 * Math.sin(frame * 0.011), -0.62 + 0.3 * Math.sin(frame * 0.0085), 0];
    const glow = 2.4 * Math.min(1, gap * 12);
    const shift = [n[0] * gap + d[0] * gap * 0.6, n[1] * gap + d[1] * gap * 0.6, 0];
    return (world) => {
      const p = mc.unrotate(world, spin);
      const r = Math.hypot(p[0], p[1], p[2]);
      if (r > 2.4) return [r - 2.2, 0, 1];
      let best = Infinity;
      let mat = 0;
      let gain = 1;
      for (const side of [1, -1]) {
        const q = [p[0] - side * shift[0], p[1] - side * shift[1], p[2]];
        const cut = -side * (q[0] * n[0] + q[1] * n[1]);
        const b = Math.max(body(q), cut);
        if (b < best) {
          best = b;
          mat = mc.MAT.brand;
          gain = 1.05;
        }
        const sc = Math.max(screen(q), cut);
        if (sc < best) {
          best = sc;
          mat = mc.MAT.accent;
          gain = 0.6 + 3.4 * mc.clamp01((q[1] + 0.62) / 1.24) ** 2;
        }
      }
      if (glow > 0) {
        const sm = Math.max(seam(p), Math.abs(p[2]) - 0.24);
        if (sm < best) {
          best = sm;
          mat = mc.MAT.accent;
          gain = glow;
        }
      }
      return [best, mat, gain];
    };
  };
};

export const createFilm = (film, brandInput, assets = {}) => {
  const spec = { ...film, brand: mc.mergeBrand(brandInput) };
  const brand = spec.brand;
  const { width: W, height: H } = mc.FORMATS[spec.format];
  const T = mc.typeScale(H);
  const beat = (id) => spec.beats.find((b) => b.id === id);
  const copyOf = (id) => beat(id).copy ?? '';
  const startOf = (id) => mc.toFrames(spec, beat(id).start);
  const endOf = (id) => mc.toFrames(spec, beat(id).start + beat(id).duration);
  const total = mc.totalFrames(spec);
  const margin = H * 0.075;

  const once = (make) => {
    let v;
    return () => (v ??= make());
  };

  const mark = cutMark((frame) => {
    const open = mc.ease.inOut(mc.clamp01((frame - startOf('write') - 70) / 26));
    const pulse = frame > startOf('ascii') ? 0.05 * Math.max(0, Math.sin((frame - startOf('ascii')) * 0.09)) : 0;
    return 0.045 + open * 0.11 + pulse;
  });
  const markPoints = once(() => {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rest = cutMark(() => 0.045)(0);
    return mc.pair(mc.scatterPoints(2200, 7, [0, 0, 0], 4), mc.surfacePoints((p) => rest(p)[0], [0, 0, 0], 2.2, 2200, rand), { spread: 0.6, mat: mc.MAT.brand });
  });

  const cameraAt = (frame) => {
    const aside = mc.ease.inOut(mc.clamp01((frame - startOf('write') + 8) / 22)) * (1 - mc.ease.inOut(mc.clamp01((frame - (startOf('ascii') - 20)) / 34)));
    const target = [-2.8 * aside, 0.15 * aside, 0];
    const push = mc.clamp01((frame - startOf('write')) / (total - startOf('write')));
    const sway = Math.sin(frame * 0.012) * 0.6;
    return mc.aim([sway, 0.55 - push * 0.25, -5.3 - aside * 0.4 + push * 0.7], target);
  };

  const world = (f, frame, o = {}) => {
    const b = mc.basis(cameraAt(frame), f.width, f.height);
    const c = mc.project(b, [0, 0, 0]);
    if (c) {
      mc.blob(f, c[0], c[1], H * 0.7, 0.1, mc.MAT.deep);
    }
    mc.stars(f, b, frame, { gain: 0.35 });
    mc.floorGrid(f, b, { y: -1.9, gain: 0.45 });
    if (o.particles !== undefined && o.particles < 1) mc.swarm(f, b, markPoints(), { progress: o.particles, frame });
    if ((o.solid ?? 1) > 0) mc.march(f, b, mark(frame), { gain: o.solid ?? 1, bounds: { center: [0, 0, 0], radius: 2.1 }, rim: 1.1, specular: 1.2, ambient: 0.04, light: [-0.75, 0.7, -0.3], maxSteps: 48 });
    return b;
  };

  const shotHud = (f, frame, name) =>
    mc.hud(f, [
      { corner: 'tl', text: 'MATCHCUT 0.3' },
      { corner: 'tr', text: mc.timecode(frame, spec.fps) },
      { corner: 'bl', text: `${W}x${H}  ${spec.fps} FPS` },
      { corner: 'br', text: name },
    ], { mat: mc.MAT.brand, alpha: 0.6 });

  const rise = (frame, start, len = 12) => mc.ease.out(mc.clamp01((frame - start) / len));

  const headline = (f, frame, value, start, o = {}) => {
    const t = rise(frame, start, 14);
    mc.text(f, o.x ?? margin, (o.y ?? margin * 1.9) + (1 - t) * H * 0.02, value, { role: o.role ?? 'title', alpha: t, mat: o.mat });
  };

  const drawWordmark = (ctx, alpha, cy, width) => {
    if (!assets.wordmark || alpha <= 0) return;
    const h = (width * assets.wordmark.height) / assets.wordmark.width;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(assets.wordmark, (W - width) / 2, cy - h / 2, width, h);
    ctx.restore();
  };

  const post = { bloom: 0.55, vignette: 0.45, grain: 0.045 };

  const cover = {
    look: { look: 'smooth' },
    post: { ...post, bloom: 0.8 },
    draw(f, frame) {
      world(f, frame);
      mc.text(f, W / 2, H * 0.86, copyOf('cover'), { role: 'title', align: 'center' });
      shotHud(f, frame, 'SHOT 01  COVER');
    },
    overlay: (ctx, frame) => drawWordmark(ctx, 1, H * 0.15, W * 0.26),
    out: { zoom: 2.4 },
  };

  let hookCursor = [W * 0.5, H * 0.5];
  const hook = {
    look: { look: 'smooth' },
    post,
    draw(f, frame) {
      const s0 = startOf('hook');
      const files = [
        { text: 'film.json    beats, copy, timing', mat: mc.MAT.brand },
        { text: 'brand.json   colours, type, marks', mat: mc.MAT.brand },
        { text: 'shots.mjs    the film, in code', mat: mc.MAT.brand },
      ];
      world(f, frame, { solid: 0.4 * (1 - rise(frame, s0, 40)) + 0.12 });
      const st = mc.terminal(f, margin * 1.2, H * 0.38, [{ text: copyOf('hook'), prompt: true }], { frame, start: s0 + 4, cps: 22, role: 'title', prompt: '$ ', blink: frame < endOf('hook') - 26 });
      files.forEach((l, k) => {
        if (frame >= s0 + 40 + k * 3) mc.text(f, margin * 1.2, H * 0.56 + k * T.head * 1.5, l.text, { role: 'head', mat: l.mat, alpha: rise(frame, s0 + 40 + k * 3, 8) });
      });
      hookCursor = st.cursor;
      shotHud(f, frame, 'SHOT 02  NEW');
    },
  };

  const write = {
    look: { look: 'ascii', edge: 2, cell: 13, floor: 0.09 },
    post,
    draw(f, frame) {
      const s0 = startOf('write');
      const local = frame - s0;
      world(f, frame, { particles: mc.ease.inOut(mc.clamp01(local / 30)), solid: mc.ease.out(mc.clamp01((local + 6) / 22)) });
      const box = { x: margin, y: H * 0.27, w: W * 0.52, h: H * 0.66 };
      const open = rise(frame, s0, 16);
      const inner = mc.panel(f, { ...box, h: box.h * open }, { title: 'shots.mjs', draw: open, mat: mc.MAT.brand });
      if (open >= 1) mc.terminal(f, inner.x, inner.y + T.small, CODE.map((t, k) => ({ text: t, prompt: true, at: 4 + k * 6 })), { frame, start: s0, prompt: '', cps: 60, role: 'body', gap: 1.4 });
      headline(f, frame, copyOf('write'), s0 + 6);
      shotHud(f, frame, 'SHOT 03  WRITE');
    },
    out: { angle: WIPE, at: [0.66, 0.5], frames: 14 },
  };

  const looks = Object.fromEntries(
    LOOKS.map((l, k) => [
      l.id,
      {
        look: l.look,
        post: l.id === 'solid' ? { ...post, bloom: 0.9 } : post,
        draw(f, frame) {
          world(f, frame);
          headline(f, frame, 'Any look.', startOf('ascii') - 4);
          mc.text(f, margin, H - margin * 1.9, l.name, { role: 'display', mat: mc.MAT.brand });
          shotHud(f, frame, `SHOT 04  LOOK ${k + 1}/4`);
        },
        out: { angle: WIPE, at: [0.66, 0.5], seed: k + 3 },
      },
    ]),
  );

  const brands = Object.fromEntries(
    BRANDS.map((b, k) => [
      b.id,
      {
        look: b.look,
        brand: mc.mergeBrand({ name: b.name, colors: b.colors, fonts: brand.fonts }),
        post: b.id === 'brand-c' ? { ...post, bloom: 0.25, vignette: 0.15 } : post,
        draw(f, frame) {
          world(f, frame);
          headline(f, frame, 'Any brand.', startOf('brand-a') - 4);
          mc.text(f, margin, H - margin * 1.9, b.name, { role: 'display', mat: mc.MAT.brand });
          shotHud(f, frame, `SHOT 05  BRAND ${k + 1}/3`);
        },
        out: { angle: WIPE, at: [0.66, 0.5], seed: k + 9 },
      },
    ]),
  );

  const ring = [W * 0.74, H * 0.56];
  const proof = {
    look: { look: 'smooth' },
    post: { ...post, bloom: 0.7 },
    draw(f, frame) {
      const s0 = startOf('proof');
      const box = { x: margin, y: H * 0.3, w: W * 0.44, h: H * 0.58 };
      const inner = mc.panel(f, box, { title: 'terminal', mat: mc.MAT.brand });
      mc.terminal(f, inner.x, inner.y + T.small * 0.6, [{ text: 'matchcut qa launch.mp4', prompt: true }], { frame, start: s0 + 4, cps: 40, role: 'body', cursor: false });
      const passed = mc.checklist(f, inner.x, inner.y + T.body * 2.4, CHECKS.map((name) => ({ name })), { frame, start: s0 + 22, every: 7, role: 'body', width: inner.w });
      const r = H * 0.2;
      const t = passed / CHECKS.length;
      const steps = 96;
      for (let k = 0; k < steps; k += 1) {
        const a0 = -Math.PI / 2 + (k / steps) * Math.PI * 2;
        const a1 = -Math.PI / 2 + ((k + 1) / steps) * Math.PI * 2;
        const on = k / steps < t;
        mc.line(f, ring[0] + Math.cos(a0) * r, ring[1] + Math.sin(a0) * r, ring[0] + Math.cos(a1) * r, ring[1] + Math.sin(a1) * r, on ? 1.4 : 0.35, on ? mc.MAT.accent : mc.MAT.grid, on ? 2.2 : 1);
      }
      mc.text(f, ring[0], ring[1] - H * 0.01, `${passed}/${CHECKS.length}`, { role: 'display', align: 'center' });
      const ready = passed === CHECKS.length;
      mc.text(f, ring[0], ring[1] + H * 0.1, ready ? 'ready to ship' : 'checking', { role: 'body', align: 'center', mat: ready ? mc.MAT.accent : mc.MAT.grid });
      headline(f, frame, copyOf('proof'), s0 + 6);
      shotHud(f, frame, 'SHOT 06  QA');
    },
    out: { at: [ring[0] / W, ring[1] / H], frames: 18 },
  };

  const cta = {
    look: { look: 'dither' },
    post,
    draw(f, frame) {
      const s0 = startOf('cta');
      world(f, frame, { solid: 0 });
      mc.terminal(f, W / 2 - T.head * 0.61 * 9, H * 0.66, [{ text: copyOf('cta'), prompt: true }], { frame, start: s0 + 16, cps: 24, role: 'head', prompt: '$ ' });
      mc.text(f, W / 2, H * 0.78, spec.url, { role: 'body', align: 'center', mat: mc.MAT.brand, alpha: rise(frame, s0 + 40) });
      shotHud(f, frame, 'SHOT 07  RUN IT');
    },
    overlay: (ctx, frame) => {
      const t = rise(frame, startOf('cta') + 4, 22);
      drawWordmark(ctx, t, H * 0.4 + (1 - t) * H * 0.02, W * 0.5);
    },
  };

  hook.out = { frames: 18 };
  const shots = { cover, hook, write, ...looks, ...brands, proof, cta };
  const edit = mc.filmEdit(spec, shots);
  const probe = mc.createField(W, H, { sampleW: 8, sampleH: 8 });
  hook.draw(probe, endOf('hook') - 1);
  const window = edit.windows.find((w) => w.out.id === 'hook');
  window.transition.at = [(hookCursor[0] + T.title * 0.4) / W, hookCursor[1] / H];
  return { spec, scene: edit, edit };
};
