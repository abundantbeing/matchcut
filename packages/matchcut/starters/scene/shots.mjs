import * as mc from 'matchcut';

export const createFilm = (film, brandInput) => {
  const spec = { ...film, brand: mc.mergeBrand(brandInput) };
  const brand = spec.brand;
  const format = mc.FORMATS[spec.format];
  const W = format.width;
  const H = format.height;
  const T = mc.typeScale(H);
  const safe = mc.safeRect(format, spec.platforms);
  const beat = (id) => spec.beats.find((b) => b.id === id);
  const copyOf = (id) => beat(id)?.copy ?? '';
  const startOf = (id) => mc.toFrames(spec, beat(id).start);
  const endOf = (id) => mc.toFrames(spec, beat(id).start + beat(id).duration);
  const lookOf = (id) => ({ look: beat(id).look ?? 'smooth' });

  const once = (make) => {
    let value;
    return () => (value ??= make());
  };

  const nameMask = once(() => mc.maskFromText(brand.name.toUpperCase(), { font: `"${brand.fonts.display}"`, size: 200, padding: 8 }));
  const hero = mc.scene([
    { sdf: mc.torus(1.25, 0.34), mat: mc.MAT.brand, bounds: { center: [0, 0, 0], radius: 1.7 } },
    { sdf: mc.box([0.55, 0.55, 0.55], 0.1), mat: mc.MAT.accent, bounds: { center: [0, 0, 0], radius: 1 } },
  ]);
  const spinning = (frame) => {
    const a = frame * 0.018;
    return (p) => hero(mc.rotateY(mc.rotateX(p, a * 0.7), a));
  };

  const camera = (frame) => {
    const t = frame / mc.totalFrames(spec);
    const a = -0.22 + t * 0.44;
    const r = mc.mix(t, 7.5, 5.8);
    return mc.aim([Math.sin(a) * r, 1.1 - t * 0.4, -Math.cos(a) * r], [0, 0.4, 0]);
  };

  const world = (f, frame) => {
    const b = mc.basis(camera(frame), f.width, f.height);
    mc.stars(f, b, frame, { gain: 0.45 });
    mc.floorGrid(f, b, { y: -1.8, gain: 0.6 });
    return b;
  };

  const rise = (frame, start, len = 12) => mc.ease.out(mc.clamp01((frame - start) / len));
  const fits = (value, role) => value.length * T[role] * 0.56 <= safe.w;
  const headline = (f, frame, id, y = safe.y + T.title) =>
    mc.text(f, safe.x, y + (1 - rise(frame, startOf(id) + 4)) * H * 0.02, copyOf(id), { role: fits(copyOf(id), 'title') ? 'title' : 'head', alpha: rise(frame, startOf(id) + 4) });
  const name = (f, b, o = {}) => mc.extrude(f, b, nameMask(), { width: 7, depth: 0.6, center: [0, 0.4, 0], gain: 1.3, ...o });

  const heroAt = once(() => {
    const p = mc.project(mc.basis(camera(endOf('reveal')), W, H), [0, 0, 0]);
    return p ? [p[0] / W, p[1] / H] : [0.5, 0.5];
  });

  const shots = {
    cover: {
      look: lookOf('cover'),
      draw(f, frame) {
        const b = world(f, frame);
        name(f, b, { reveal: rise(frame, 0, 18) });
      },
      out: { zoom: 2.4 },
    },
    hook: {
      look: lookOf('hook'),
      draw(f, frame) {
        world(f, frame);
        mc.text(f, W / 2, H / 2, mc.decode(copyOf('hook'), { frame, start: startOf('hook') + 4, duration: 22 }), { role: 'title', align: 'center' });
      },
    },
    reveal: {
      look: lookOf('reveal'),
      draw(f, frame) {
        const b = world(f, frame);
        mc.march(f, b, spinning(frame), { rim: 1, specular: 1 });
        headline(f, frame, 'reveal', safe.y + safe.h - T.title * 0.6);
      },
      get out() {
        return { at: heroAt() };
      },
    },
    feature: {
      look: lookOf('feature'),
      draw(f, frame) {
        const b = world(f, frame);
        mc.march(f, b, spinning(frame), { rim: 1, specular: 1 });
        const box = { x: safe.x, y: safe.y + T.title * 1.8, w: safe.w * 0.42, h: safe.h * 0.5 };
        const inner = mc.panel(f, box, { title: brand.name, mat: mc.MAT.brand });
        mc.terminal(f, inner.x, inner.y + T.small, [{ text: 'Show the feature here', prompt: true }], { frame, start: startOf('feature') + 8, role: 'body' });
        headline(f, frame, 'feature');
      },
    },
    proof: {
      look: lookOf('proof'),
      draw(f, frame) {
        const b = world(f, frame);
        mc.march(f, b, spinning(frame), { rim: 1, specular: 1, gain: 0.6 });
        headline(f, frame, 'proof');
      },
    },
    cta: {
      look: lookOf('cta'),
      draw(f, frame) {
        const b = world(f, frame);
        name(f, b, { width: 6, center: [0, 0.9, 0], reveal: rise(frame, startOf('cta'), 20) });
        mc.text(f, W / 2, H * 0.7, copyOf('cta'), { role: 'head', align: 'center', alpha: rise(frame, startOf('cta') + 16) });
        mc.text(f, W / 2, H * 0.7 + T.head * 1.4, spec.url, { role: 'body', align: 'center', mat: mc.MAT.accent, alpha: rise(frame, startOf('cta') + 24) });
      },
    },
  };

  const post = (frame) => ({ grain: 0.05, vignette: 0.4, bloom: beatAtLook(frame) === 'smooth' ? 0.9 : 0.45 });
  const beatAtLook = (frame) => mc.beatAt(spec, frame).beat.look;
  const scene = mc.filmEdit(spec, Object.fromEntries(Object.entries(shots).map(([id, s]) => [id, { ...s, out: s.out, post }])));
  return { spec, scene, camera };
};
