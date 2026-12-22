import { readFileSync } from 'node:fs';
import * as mc from 'matchcut';
import { createCanvas } from 'matchcut';
import { fontsource, nodeCanvas, useFonts } from 'matchcut/node';

await nodeCanvas();
const here = import.meta.url;
const fonts = await useFonts([
  fontsource('@fontsource/cinzel', { weight: 700, from: here }),
  fontsource('@fontsource/noto-sans-egyptian-hieroglyphs', { subset: 'egyptian-hieroglyphs', family: 'Hieroglyphs', from: here }),
]);

const concept = JSON.parse(readFileSync(new URL('./concept.json', here), 'utf8'));
const seed = process.env.MATCHCUT_SEED ? Number(process.env.MATCHCUT_SEED) : concept.seed;
const draft = process.env.MATCHCUT_DRAFT === '1';

const brand = mc.mergeBrand({
  name: 'The Voice of Stone',
  colors: { bg: '#060504', ink: '#f3e6cc', primary: '#c7a574', accent: '#ffc463', danger: '#ff7a2e' },
  fonts: { display: 'Cinzel' },
});
const direction = mc.direct({ ...concept, seed, brand });
const spec = direction.spec;
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = spec.fps;
const r = mc.rng(direction.seed);
const type = mc.typeSystem({ fps, entrance: 'wipe', duration: 0.7, stagger: 0.06, weight: 700 });

const beat = (id) => spec.beats.find((b) => b.id === id);
const startOf = (id) => Math.round(beat(id).start * fps);
const framesOf = (id) => Math.round(beat(id).duration * fps);
const local = (id, frame) => mc.clamp01((frame - startOf(id)) / framesOf(id));
const copy = (id) => beat(id).copy;
const lens = (mm) => mc.focalForMm(mm, H);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

const SIGNS = [...'𓀀𓁐𓂀𓃒𓄿𓅓𓆣𓇋𓈖𓉐𓊪𓋴𓌳𓍿𓎛𓏏𓆓𓂝𓅱𓃀𓊃𓈎𓋹𓍯𓇳𓁹𓆑𓏞'];
const ROWS = 4;
const COLS = 11;
const TILE = 1.5;
const SEAM = 0.035;
const PLINTH = 0.7;
const EYE = { row: 1, col: 6 };

const tileMask = (sign, px = 256) => {
  const c = createCanvas(px, px);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.font = `${Math.round(px * 0.62)}px "Hieroglyphs"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(sign, px / 2, px * 0.47);
  ctx.fillRect(px * 0.04, px * 0.93, px * 0.92, px * 0.025);
  return mc.maskFromImageData(ctx.getImageData(0, 0, px, px).data, px, px);
};

const tiles = [];
for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    const isEye = row === EYE.row && col === EYE.col;
    const sign = isEye ? '𓂀' : SIGNS[Math.floor(r() * SIGNS.length)];
    const mask = tileMask(sign, isEye ? 512 : 256);
    const at = [(col - (COLS - 1) / 2) * TILE, PLINTH + TILE / 2 + (ROWS - 1 - row) * TILE, 0];
    const mesh = mc.relief(mask, { columns: isEye ? 260 : 64, depth: 0.09, width: TILE - SEAM, carve: true, bevel: isEye ? 3 : 1 });
    const glow = mc.cloudOf(mc.pointsFromMask(mask, isEye ? 900 : 420, { width: TILE - SEAM, center: [at[0], at[1], 0.07], seed: row * 31 + col }));
    tiles.push({ row, col, at, mesh, glow, isEye, order: col / COLS + (ROWS - 1 - row) * 0.04 + r() * 0.12 });
  }
}
const eye = tiles.find((t) => t.isEye);
const wallTop = PLINTH + ROWS * TILE;
const plinth = mc.meshFrom(
  [-9, 0, 0, 9, 0, 0, 9, PLINTH, 0, -9, PLINTH, 0, -9, wallTop, 0, 9, wallTop, 0, 9, wallTop + 2.4, 0, -9, wallTop + 2.4, 0],
  [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6],
  { normalize: false },
);
const ground = mc.meshFrom([-40, 0, -60, 40, 0, -60, 40, 0, 0.5, -40, 0, 0.5], [0, 2, 1, 0, 3, 2], { normalize: false });

const light = { key: [-1, 0.2, -0.07], keyGain: 1.25, back: [0.6, 0.5, 0.4], backGain: 0.3, ambient: 0.015, specular: 0.3, fog: 0.018 };

const dust = Array.from({ length: 900 }, (_, k) => [(mc.hash(k, 3, 1) - 0.5) * 22, mc.hash(k, 3, 2) * 8, -0.4 - mc.hash(k, 3, 3) * 14]);
const drawDust = (f, cam, frame, gain = 1) => {
  const b = mc.basis(cam, f.width, f.height);
  for (let k = 0; k < dust.length; k += 1) {
    const t = frame / fps;
    const p = [dust[k][0] + Math.sin(t * 0.3 + k) * 0.15 + t * 0.06, dust[k][1] + Math.sin(t * 0.21 + k * 1.7) * 0.12, dust[k][2]];
    const s = mc.project(b, p);
    if (!s || s[2] < 0.3) continue;
    const lit = mc.clamp01(0.5 - p[0] * 0.05);
    const near = Math.min(4, 0.6 / s[2]);
    mc.blob(f, s[0], s[1], Math.max(0.7, mc.projectedSize(b, 0.012, s[2]) * (1 + near)), (0.1 + 0.35 * lit) * gain / (1 + near * 1.5), mc.MAT.ink);
  }
};

const drawWall = (f, cam, o = {}) => {
  mc.drawMesh(f, cam, ground, { mat: mc.MAT.deep, light, gain: 0.55 });
  mc.drawMesh(f, cam, plinth, { mat: mc.MAT.brand, light, gain: 0.8 });
  for (const t of tiles) {
    const lit = o.lit ? o.lit(t) : 0;
    const lift = o.lift ? o.lift(t) : 0;
    mc.drawMesh(f, cam, t.mesh, { pose: { at: t.at }, mat: mc.MAT.brand, light, sweep: o.sweep, gain: 1 - 0.35 * lift });
    if (lit > 0 && lift < 1) mc.drawCloud(f, cam, t.glow, { pose: { at: [0, 0, -0.07 * lit] }, mat: mc.MAT.accent, emissive: true, gain: 1.8 * lit * (1 - lift), size: 0.022, maxRadius: 3, light: { fog: 0.02 } });
  }
};

const eyeAt = eye.at;
const eyeStart = mc.add(eyeAt, [-0.42, -0.2, -0.95]);
const eyeEnd = mc.add(eyeAt, [-0.22, -0.16, -0.78]);
const eyeCam = (frame) => {
  const k = mc.ease.inOut(local('eye', frame));
  return mc.aim(mix(eyeStart, eyeEnd, k), mix(mc.add(eyeAt, [0.05, -0.02, 0]), mc.add(eyeAt, [0.02, 0.02, 0]), k), { focal: lens(50) });
};
const wallEnd = [2.6, 0.45, -8.2];
const wallLook = [0.8, 3.9, 0];
const wallCam = (frame) => {
  const k = mc.ease.inOut(local('wall', frame));
  const pos = mix(eyeEnd, wallEnd, k);
  const look = mix(mc.add(eyeAt, [0.02, 0.02, 0]), wallLook, Math.min(1, k * 1.15));
  return mc.aim(pos, look, { focal: lens(50 + 8 * k) });
};
const wakeCam = (frame) => {
  const k = mc.ease.out(local('wake', frame));
  return mc.aim(mix(wallEnd, [2.2, 0.6, -9.6], k), wallLook, { focal: lens(58 - 8 * k) });
};


const signCloud = (t) => {
  const pts = new Float32Array(t.glow.points.length);
  for (let k = 0; k < t.glow.count; k += 1) {
    pts[k * 3] = t.glow.points[k * 3] - t.at[0];
    pts[k * 3 + 1] = t.glow.points[k * 3 + 1] - t.at[1];
    pts[k * 3 + 2] = 0;
  }
  return pts;
};
const signs = tiles.map((t) => ({ tile: t, local: signCloud(t) }));
const total = signs.reduce((s, g) => s + g.tile.glow.count, 0);
const all = mc.cloudOf(new Float32Array(total * 3));
const buf = new Float32Array(total * 3);
const place = (fn) => {
  let o = 0;
  signs.forEach((g, i) => {
    const { at, spin = 0, scale = 1, scatter = 0 } = fn(g, i);
    const c = Math.cos(spin);
    const sn = Math.sin(spin);
    for (let k = 0; k < g.tile.glow.count; k += 1) {
      const x = g.local[k * 3] * scale;
      const y = g.local[k * 3 + 1] * scale;
      const j = o + k;
      const sx = scatter * (mc.hash(j, 2, 1) - 0.5);
      const sy = scatter * (mc.hash(j, 2, 2) - 0.5);
      const sz = scatter * (mc.hash(j, 2, 3) - 0.5);
      buf[j * 3] = at[0] + x * c + sx;
      buf[j * 3 + 1] = at[1] + y + sy;
      buf[j * 3 + 2] = at[2] + x * sn + sz;
    }
    o += g.tile.glow.count;
  });
  return buf;
};
const glowSigns = (f, cam, positions, gain = 1.7, size = 0.022, maxRadius = 3) =>
  mc.drawCloud(f, cam, all, { positions, mat: mc.MAT.accent, emissive: true, gain, size, maxRadius, light: { fog: 0.02 } });

const wakeAt = (k) =>
  place((g) => {
    const u = mc.ease.inOut(mc.clamp01((k - g.tile.order * 0.55) / 0.45));
    const drift = mc.hash(g.tile.row, g.tile.col, 4) - 0.5;
    return { at: [g.tile.at[0] + drift * 1.2 * u, g.tile.at[1] + u * (0.6 + 0.6 * mc.hash(g.tile.col, 7)), -u * (2.5 + 4 * mc.hash(g.tile.row, g.tile.col, 5))], spin: drift * 0.8 * u };
  });

const flightPlace = (g, i) => {
  const lane = mc.hash(i, 9, 1);
  const side = i % 2 === 0 ? -1 : 1;
  const keep = i % 3 === 0;
  return { at: [side * (1.0 + 1.4 * lane), 0.8 + 3.2 * mc.hash(i, 9, 2), keep ? -3 + i * 0.6 : -999], spin: side * 0.6 * (0.4 + mc.hash(i, 9, 3)), scale: 0.8 };
};
const flightCam = (frame) => {
  const k = mc.ease.inOut(local('flight', frame));
  const z = -8 + 26 * k;
  return mc.aim([Math.sin(k * 2.4) * 0.35, 1.9 + Math.sin(k * 1.7) * 0.2, z], [Math.sin(k * 2.4 + 0.5) * 0.45, 2.0, z + 6], { focal: lens(34), roll: Math.sin(k * 2.6) * 0.08 });
};

const HALL = 3.1;
const hallTiles = [];
for (let rep = 0; rep < 3; rep += 1) {
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const slot = Math.floor(i / 2);
    const along = (slot % 11) * TILE + rep * 11 * TILE - 6;
    const y = PLINTH * 0.4 + TILE / 2 + Math.floor(slot / 11) * TILE;
    hallTiles.push({ t, at: [side * HALL, y, along], rotate: [0, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0], lit: mc.hash(i, rep, 8) < 0.55 });
  });
}
const hallLight = { key: [0, 0.3, -1], keyGain: 0.6, back: [0, 1, 0.3], backGain: 0.3, ambient: 0.04, specular: 0.2, fog: 0.07 };
const drawHall = (f, cam, frame) => {
  for (const h of hallTiles) {
    const dz = h.at[2] - cam.pos[2];
    if (dz < -3 || dz > 26) continue;
    mc.drawMesh(f, cam, h.t.mesh, { pose: { at: h.at, rotate: h.rotate }, mat: mc.MAT.brand, light: hallLight, gain: 0.8 });
    if (h.lit) {
      const local = signs[tiles.indexOf(h.t)].local;
      const flicker = 0.85 + 0.15 * Math.sin(frame * 0.3 + h.at[2]);
      mc.drawCloud(f, cam, mc.cloudOf(local), { pose: { at: [h.at[0] - Math.sign(h.at[0]) * 0.01, h.at[1], h.at[2]], rotate: h.rotate }, mat: mc.MAT.accent, emissive: true, gain: 1.5 * flicker, size: 0.022, maxRadius: 3, light: { fog: 0.06 } });
    }
  }
};

const ROW = 9;
const rowSigns = signs.slice(0, ROW);
const rowWidth = 7.6;
const lineCam = mc.aim([0, 0, -9], [0, 0, 0], { focal: lens(60) });
const rowCount = rowSigns.reduce((s, g) => s + g.tile.glow.count, 0);
const rowCloud = mc.cloudOf(new Float32Array(rowCount * 3));
const rowFrom = (() => {
  const out = new Float32Array(rowCount * 3);
  let o = 0;
  rowSigns.forEach((g, i) => {
    const x0 = (i - (ROW - 1) / 2) * (rowWidth / ROW);
    for (let k = 0; k < g.tile.glow.count; k += 1, o += 1) {
      out[o * 3] = x0 + g.local[k * 3] * 0.55;
      out[o * 3 + 1] = g.local[k * 3 + 1] * 0.55 + 0.05;
      out[o * 3 + 2] = 0;
    }
  });
  return out;
})();
const ruleY = -0.62;
const rowTo = (() => {
  const out = new Float32Array(rowCount * 3);
  for (let k = 0; k < rowCount; k += 1) {
    const slot = Math.round((rowFrom[k * 3] / rowWidth + 0.5) * ROW - 0.5);
    out[k * 3] = (slot - (ROW - 1) / 2 + (mc.hash(k, 4, 1) - 0.5) * 1.02) * (rowWidth / ROW);
    out[k * 3 + 1] = ruleY + (mc.hash(k, 4, 2) - 0.5) * 0.025;
    out[k * 3 + 2] = 0;
  }
  return out;
})();
const rowOut = new Float32Array(rowCount * 3);
const rowAt = (k) => {
  for (let i = 0; i < rowCount; i += 1) {
    const lag = 0.35 * mc.clamp01(0.5 + rowFrom[i * 3] / rowWidth) + 0.1 * mc.hash(i, 5);
    const u = mc.ease.inOut(mc.clamp01((k - lag) / 0.55));
    rowOut[i * 3] = rowFrom[i * 3] + (rowTo[i * 3] - rowFrom[i * 3]) * u;
    rowOut[i * 3 + 1] = rowFrom[i * 3 + 1] + (rowTo[i * 3 + 1] - rowFrom[i * 3 + 1]) * u;
    rowOut[i * 3 + 2] = Math.sin(u * Math.PI) * -0.3 * mc.hash(i, 6);
  }
  return rowOut;
};

const look = { look: 'smooth' };
const post = { bloom: 0.85, vignette: 0.55, grain: 0.035 };

const shots = {
  eye: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.9],
    draw: (f, frame) => {
      const k = local('eye', frame);
      const cam = eyeCam(frame);
      drawWall(f, cam, { sweep: { axis: [1, 0, 0], at: eyeAt[0] - 0.9 + 1.4 * k, width: 0.28, gain: 0.7 } });
      drawDust(f, cam, frame, 0.6);
      mc.haze(f, { start: 2, density: 0.045 });
      mc.defocus(f, { focus: mc.distance(cam.pos, eyeAt), aperture: 1.4, max: 5 });
      mc.graduate(f, { edge: 'bottom', start: 0.45, amount: 0.85 });
      const at = startOf('eye') + Math.round(0.5 * fps);
      type.caption(f, frame, W / 2, H * 0.82, copy('eye'), { at, until: startOf('eye') + framesOf('eye') - Math.round(0.5 * fps), role: 'title', mat: mc.MAT.ink });
    },
  },
  wall: {
    look,
    post,
    subject: (frame) => mc.onScreen(wallCam(frame), eyeAt, TILE * 0.5, W, H),
    draw: (f, frame) => {
      const k = local('wall', frame);
      const cam = wallCam(frame);
      const wave = mc.clamp01((k - 0.12) / 0.8) * 1.3;
      drawWall(f, cam, { lit: (t) => (t.isEye ? mc.clamp01(k * 3) : mc.ease.out(mc.clamp01((wave - t.order) * 5))), sweep: { axis: [1, 0, 0], at: eyeAt[0] + 0.5 + (10 - eyeAt[0]) * mc.ease.in(k), width: 0.28 + 0.9 * k, gain: 0.7 - 0.15 * k } });
      drawDust(f, cam, frame, 0.6 + 0.4 * k);
      mc.haze(f, { start: 2, density: 0.045 });
      const soft = 1 - mc.ease.inOut(mc.clamp01(k / 0.6));
      if (soft > 0) mc.defocus(f, { focus: mc.distance(cam.pos, eyeAt), aperture: 1.4 * soft, max: 5 });
      mc.graduate(f, { edge: 'bottom', start: 0.45, amount: 0.85 * soft });
    },
  },
  wake: {
    look,
    post,
    subject: () => [0.55, 0.42, 0.6],
    out: { glow: 0.25 },
    draw: (f, frame) => {
      const k = local('wake', frame);
      const cam = wakeCam(frame);
      drawWall(f, cam, { lift: () => mc.clamp01(k * 2.5) });
      const ignite = mc.ease.out(mc.clamp01((frame - startOf('wake')) / 6)) * Math.exp(-Math.max(0, frame - startOf('wake') - 6) / 8);
      glowSigns(f, cam, wakeAt(k), 1.8 + 2.2 * ignite);
      drawDust(f, cam, frame, 1 + 0.4 * k);
      mc.haze(f, { start: 2, density: 0.045 * (1 - 0.4 * k) });
      mc.defocus(f, { focus: 7, aperture: 1.2 * mc.ease.inOut(k), max: 4 });
    },
  },
  flight: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.4],
    out: { blend: 0.22 },
    draw: (f, frame) => {
      const cam = flightCam(frame);
      drawHall(f, cam, frame);
      glowSigns(f, cam, place(flightPlace), 1.7, 0.03, 4);
      drawDust(f, cam, frame, 0.8);
      mc.haze(f, { start: 6, density: 0.06 });
      mc.defocus(f, { focus: 6, aperture: 0.3, max: 2 });
    },
  },
  line: {
    look,
    post,
    subject: () => [0.5, 0.5, 0.5],
    draw: (f, frame) => {
      const k = local('line', frame);
      mc.drawCloud(f, lineCam, rowCloud, { positions: rowAt(mc.clamp01(k * 1.6)), mat: mc.MAT.accent, emissive: true, gain: 1.7, size: 0.018, maxRadius: 2 });
      const at = startOf('line') + Math.round(0.42 * framesOf('line'));
      type.caption(f, frame, W / 2, H * 0.47, copy('line'), { at, role: 'title', mat: mc.MAT.ink });
    },
  },
};

const film = mc.filmEdit(spec, shots, { width: W, height: H, plan: mc.joinPlan(direction) });
film.fonts = fonts;

export { spec, direction };
export default film;
