import * as mc from 'matchcut';
import { fontsource, nodeCanvas, useFonts } from 'matchcut/node';

await nodeCanvas();
const here = import.meta.url;
await useFonts([
  fontsource('@fontsource/manrope', { weight: 800, family: 'Manrope Heavy', from: here }),
  fontsource('@fontsource/manrope', { weight: 700, family: 'Manrope', from: here }),
  fontsource('@fontsource/manrope', { weight: 500, family: 'Manrope Medium', from: here }),
]);

const draft = process.env.MATCHCUT_DRAFT === '1';
const W = draft ? 960 : 1920;
const H = draft ? 540 : 1080;
const fps = 24;
const u = H / 1080;

const paper = '#f3f2ee';
const ink = '#111214';
const muted = '#878a91';
const accent = '#3d5afe';
const night = '#0e0f12';
const hue = { blue: '#2f80ff', coral: '#ff6b4a', green: '#1fb877', amber: '#f0a020', violet: '#7b61ff', board: '#111214' };
const brand = mc.mergeBrand({ name: 'Plotwell', colors: { bg: paper, ink, primary: accent, accent: hue.violet, danger: '#ff3b30' }, fonts: { display: 'Manrope' } });

const head = { font: 'Manrope', weight: 700, tracking: -0.035, color: ink, entrance: 'rise', stagger: 0.8, frames: 16 };
const label = { font: 'Manrope', weight: 700, tracking: 0.32, color: muted, entrance: 'track', stagger: 0.5, frames: 22 };
const look = mc.smooth({ over: true });
const post = { bloom: 0, grain: 0.012, vignette: 0.08 };
const nothing = () => {};

const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const tint = (c, k, a = 1) => {
  const [r, g, b] = hex(c);
  return `rgba(${Math.round(255 + (r - 255) * k)},${Math.round(255 + (g - 255) * k)},${Math.round(255 + (b - 255) * k)},${a})`;
};
const rgba = (c, a) => {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
};
const mix = (a, b, t) => a + (b - a) * t;
const back = (t) => {
  const x = mc.clamp01(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};
const rr = (ctx, x, y, w, h, r) => {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
};
const fill = (ctx, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
};
const font = (ctx, size, family = 'Manrope') => {
  ctx.font = `${size}px "${family}"`;
};

const G = { x: W * 0.075, y: H * 0.29, w: W * 0.85, h: H * 0.64 };
const DAYS = ['MON 16', 'TUE 17', 'WED 18', 'THU 19', 'FRI 20'];
const colW = G.w / DAYS.length;
const rowH = G.h / 10;
const slot = (day, start, dur) => ({ x: G.x + day * colW + 6 * u, y: G.y + (start - 8) * rowH + 3 * u, w: colW - 12 * u, h: dur * rowH - 6 * u });

const TASKS = [
  [0, 9, 0.5, 'Standup', 'blue'], [0, 9.5, 2, 'Q3 deck', 'coral'], [0, 12, 1, 'Lunch with Sam', 'green'], [0, 14, 2, 'Deep work', 'violet'], [0, 16.5, 1, 'Gym', 'amber'],
  [1, 8.5, 0.5, 'Pay rent', 'amber'], [1, 10, 1, 'Design review', 'blue'], [1, 11, 1, 'Q3 deck', 'coral'], [1, 13.5, 1, 'Dentist', 'green'], [1, 15, 1, 'Inbox zero', 'blue'], [1, 16.5, 0.5, 'Call mom', 'green'],
  [2, 9, 3, 'Deep work', 'violet'], [2, 12.5, 1, 'Lunch', 'green'], [2, 14, 0.5, '1:1 with Priya', 'blue'], [2, 15, 1.5, 'Hiring loop', 'coral'], [2, 17, 0.5, 'Groceries', 'amber'],
  [3, 9, 0.5, 'Standup', 'blue'], [3, 10, 1.5, 'Budget', 'coral'], [3, 12, 1, 'Lunch', 'green'], [3, 13.5, 2, 'Deep work', 'violet'], [3, 16, 1, 'Gym', 'amber'],
  [4, 9, 1, 'Retro', 'blue'], [4, 10.5, 2, 'Launch notes', 'coral'], [4, 13, 1, 'Lunch', 'green'], [4, 14.5, 1, 'Expenses', 'amber'], [4, 16, 1, 'Week review', 'violet'],
].map(([day, start, dur, name, color], k) => ({ k, day, start, dur, name, color: hue[color] }));
const clock = (h) => `${Math.floor(h) > 12 ? Math.floor(h) - 12 : Math.floor(h)}:${h % 1 ? '30' : '00'}`;

const shadow = (ctx, blur, y, a = 0.12) => {
  ctx.shadowColor = `rgba(17,18,20,${a})`;
  ctx.shadowBlur = blur * u;
  ctx.shadowOffsetY = y * u;
};
const noShadow = (ctx) => {
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
};

const block = (ctx, b, box, o = {}) => {
  const a = o.alpha ?? 1;
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  if (o.glow) {
    ctx.shadowColor = rgba(b.color, 0.55 * o.glow);
    ctx.shadowBlur = 40 * u * o.glow;
  } else shadow(ctx, 10, 3, 0.06);
  rr(ctx, box.x, box.y, box.w, box.h, 10 * u);
  ctx.fillStyle = o.chip > 0.5 ? '#ffffff' : tint(b.color, 0.2);
  ctx.fill();
  noShadow(ctx);
  if (o.alarm) {
    ctx.lineWidth = 3 * u;
    ctx.strokeStyle = `rgba(255,59,48,${o.alarm})`;
    ctx.stroke();
  }
  ctx.save();
  rr(ctx, box.x, box.y, box.w, box.h, 10 * u);
  ctx.clip();
  ctx.fillStyle = b.color;
  if (o.chip) {
    ctx.beginPath();
    ctx.arc(box.x + 28 * u, box.y + box.h / 2, 9 * u, 0, Math.PI * 2);
    ctx.fill();
  } else ctx.fillRect(box.x, box.y, 6 * u, box.h);
  ctx.fillStyle = ink;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const size = (o.chip ? 25 : 20) * u;
  font(ctx, size);
  const tx = box.x + (o.chip ? 48 * u : 17 * u);
  const ty = o.chip ? box.y + box.h / 2 - size * 0.6 : box.y + 9 * u;
  ctx.fillText(b.name, tx, ty);
  if (!o.chip && box.h > 46 * u) {
    ctx.fillStyle = muted;
    font(ctx, 16 * u, 'Manrope Medium');
    ctx.fillText(`${clock(o.at ?? b.start)} to ${clock((o.at ?? b.start) + b.dur)}`, tx, ty + 26 * u);
  }
  if (o.lock) {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2.5 * u;
    const lx = box.x + box.w - 34 * u;
    const ly = box.y + 14 * u;
    ctx.globalAlpha = a * o.lock;
    ctx.beginPath();
    ctx.arc(lx + 9 * u, ly + 8 * u, 6 * u, Math.PI, 0);
    ctx.stroke();
    rr(ctx, lx, ly + 8 * u, 18 * u, 14 * u, 3 * u);
    ctx.fillStyle = b.color;
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
};

const chipBox = (ctx, b, cx, cy) => {
  font(ctx, 25 * u);
  const w = ctx.measureText(b.name).width + 74 * u;
  const h = 62 * u;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
};
const lerpBox = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });

const grid = (ctx, alpha = 1, labels = 1) => {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(17,18,20,0.07)';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  for (let k = 0; k <= 10; k += 1) {
    ctx.beginPath();
    ctx.moveTo(G.x, G.y + k * rowH);
    ctx.lineTo(G.x + G.w, G.y + k * rowH);
    ctx.stroke();
  }
  for (let d = 1; d < DAYS.length; d += 1) {
    ctx.beginPath();
    ctx.moveTo(G.x + d * colW, G.y);
    ctx.lineTo(G.x + d * colW, G.y + G.h);
    ctx.stroke();
  }
  ctx.globalAlpha = alpha * labels;
  ctx.fillStyle = muted;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  font(ctx, 16 * u);
  DAYS.forEach((d, k) => ctx.fillText(d, G.x + k * colW + 8 * u, G.y - 16 * u));
  ctx.textAlign = 'right';
  font(ctx, 14 * u, 'Manrope Medium');
  for (let k = 1; k < 10; k += 1) ctx.fillText(`${((7 + k) % 12) + 1}`, G.x - 12 * u, G.y + k * rowH + 5 * u);
  ctx.restore();
};

const scatter = TASKS.map((b) => {
  const a = mc.hash(b.k, 7, 1) * Math.PI * 2;
  const r = Math.sqrt(mc.hash(b.k, 8, 1));
  return { x: W * 0.5 + Math.cos(a) * r * W * 0.33, y: H * 0.62 + Math.sin(a) * r * H * 0.27, turn: (mc.hash(b.k, 9, 1) - 0.5) * 0.5 };
});

const PILE = 84;
const pileShot = {
  id: 'pile',
  frames: PILE,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    let landed = 0;
    for (const b of TASKS) {
      const t0 = 4 + b.k * 2;
      const k = (frame - t0) / 11;
      if (k <= 0) continue;
      if (k >= 1) landed += 1;
      const p = scatter[b.k];
      const y = mix(-H * 0.15, p.y, back(k));
      const box = chipBox(ctx, b, p.x, y);
      ctx.save();
      ctx.translate(p.x, y);
      ctx.rotate(p.turn * mc.ease.out(k));
      ctx.translate(-p.x, -y);
      block(ctx, b, box, { chip: 1 });
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = ink;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    font(ctx, 190 * u, 'Manrope Heavy');
    ctx.fillText(String(landed), G.x - 8 * u, H * 0.25);
    ctx.restore();
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'THINGS ON YOUR PLATE THIS WEEK', { ...label, x: G.x, y: H * 0.29, size: 20 * u, at: 10 });
  },
};

const wrong = TASKS.map((b) => ({ day: Math.floor(mc.hash(b.k, 3, 4) * 5), start: 8 + Math.floor(mc.hash(b.k, 5, 4) * 16) / 2 }));
const conflicts = TASKS.map((b, k) => TASKS.some((c, j) => j !== k && wrong[j].day === wrong[k].day && wrong[j].start < wrong[k].start + b.dur && wrong[k].start < wrong[j].start + c.dur));

const CLASH = 66;
const clashShot = {
  id: 'clash',
  frames: CLASH,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    const shake = mc.clamp01((frame - 20) / 20);
    ctx.save();
    ctx.translate(Math.sin(frame * 2.7) * 4 * u * shake, Math.cos(frame * 3.1) * 3 * u * shake);
    grid(ctx, mc.clamp01(frame / 6));
    for (const b of TASKS) {
      const k = mc.clamp01((frame - b.k * 0.8) / 6);
      if (k <= 0) continue;
      const w = wrong[b.k];
      const box = slot(w.day, w.start, b.dur);
      const pop = back(k);
      const c = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(pop, pop);
      ctx.translate(-c.x, -c.y);
      block(ctx, b, box, { at: w.start, alarm: conflicts[b.k] ? (0.55 + 0.45 * Math.sin(frame * 0.7)) * mc.clamp01((frame - 22) / 8) : 0 });
      ctx.restore();
    }
    ctx.restore();
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'No room.', { ...head, x: G.x, y: H * 0.13, size: 76 * u, at: 10 });
    mc.title(ctx, frame, 'No plan.', { ...head, x: G.x + 330 * u, y: H * 0.13, size: 76 * u, at: 24, color: '#ff3b30' });
  },
};

const phoneH = H * 0.84;
const phoneW = phoneH * 0.462;
const PX = W * 0.66;
const button = { x: PX - phoneW * 0.39, y: H * 0.5 + phoneH * 0.33, w: phoneW * 0.78, h: phoneH * 0.075 };
const sparkle = (ctx, x, y, r) => {
  ctx.beginPath();
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4 - Math.PI / 2;
    const d = k % 2 ? r * 0.32 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
};
const phone = (ctx, frame, lift) => {
  const cy = H * 0.5 + lift;
  const x = PX - phoneW / 2;
  const y = cy - phoneH / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 80 * u;
  ctx.shadowOffsetY = 30 * u;
  rr(ctx, x, y, phoneW, phoneH, phoneW * 0.14);
  ctx.fillStyle = '#1c1d21';
  ctx.fill();
  noShadow(ctx);
  ctx.lineWidth = 2 * u;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();
  const b = 11 * u;
  rr(ctx, x + b, y + b, phoneW - 2 * b, phoneH - 2 * b, phoneW * 0.12);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.clip();
  const sx = x + b + 26 * u;
  ctx.fillStyle = ink;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  font(ctx, 15 * u);
  ctx.fillText('9:41', sx, y + b + 22 * u);
  rr(ctx, PX - 46 * u, y + b + 14 * u, 92 * u, 26 * u, 13 * u);
  ctx.fill();
  font(ctx, 36 * u, 'Manrope Heavy');
  ctx.fillText('This week', sx, y + b + 78 * u);
  ctx.fillStyle = muted;
  font(ctx, 17 * u, 'Manrope Medium');
  ctx.fillText('26 tasks, none scheduled', sx, y + b + 126 * u);
  const press = mc.clamp01((frame - 50) / 4) * (1 - mc.clamp01((frame - 56) / 6));
  const go = mc.clamp01((frame - 54) / 16);
  TASKS.slice(0, 7).forEach((t, k) => {
    const ry = y + b + 178 * u + k * 62 * u;
    const out = mc.ease.in(mc.clamp01(go * 1.6 - k * 0.09));
    ctx.save();
    ctx.globalAlpha = 1 - out;
    ctx.translate(0, -out * 40 * u);
    shadow(ctx, 8, 2, 0.05);
    rr(ctx, sx - 6 * u, ry, phoneW - 2 * b - 40 * u, 50 * u, 12 * u);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    noShadow(ctx);
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(sx + 16 * u, ry + 25 * u, 6 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    font(ctx, 17 * u);
    ctx.fillText(t.name, sx + 34 * u, ry + 14 * u);
    ctx.restore();
  });
  const s = 1 - 0.04 * press;
  ctx.save();
  ctx.translate(button.x + button.w / 2, button.y + lift + button.h / 2);
  ctx.scale(s, s);
  ctx.translate(-(button.x + button.w / 2), -(button.y + lift + button.h / 2));
  ctx.shadowColor = rgba(accent, 0.5);
  ctx.shadowBlur = 30 * u;
  ctx.shadowOffsetY = 10 * u;
  rr(ctx, button.x, button.y + lift, button.w, button.h, button.h / 2);
  const g = ctx.createLinearGradient(button.x, 0, button.x + button.w, 0);
  g.addColorStop(0, accent);
  g.addColorStop(1, hue.violet);
  ctx.fillStyle = g;
  ctx.fill();
  noShadow(ctx);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  font(ctx, 22 * u);
  ctx.fillText('Autoplan', button.x + button.w / 2 + 14 * u, button.y + lift + button.h / 2);
  sparkle(ctx, button.x + button.w / 2 - 62 * u, button.y + lift + button.h / 2, 11 * u);
  ctx.restore();
  const ring = mc.clamp01((frame - 51) / 18);
  if (ring > 0 && ring < 1) {
    ctx.strokeStyle = rgba(accent, 0.5 * (1 - ring));
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(button.x + button.w / 2, button.y + lift + button.h / 2, 30 * u + ring * phoneW * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
};
const finger = (ctx, frame) => {
  const k = mc.ease.inOut(mc.clamp01((frame - 34) / 16));
  if (k <= 0) return;
  const press = mc.clamp01((frame - 50) / 4) * (1 - mc.clamp01((frame - 56) / 6));
  const tx = button.x + button.w * 0.62;
  const ty = button.y + button.h * 0.55;
  const x = mix(W * 0.98, tx, k);
  const y = mix(H * 1.05, ty, k);
  ctx.save();
  ctx.globalAlpha = mc.clamp01(k * 3) * (1 - mc.clamp01((frame - 62) / 8));
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(x, y, (26 - 5 * press) * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
};

const REVEAL = 84;
const revealShot = {
  id: 'reveal',
  frames: REVEAL,
  local: true,
  look,
  draw: nothing,
  post: { ...post, bloom: 0.25, bloomRadius: 20 * u, vignette: 0.25 },
  underlay: (ctx, frame) => {
    fill(ctx, night);
    const g = ctx.createRadialGradient(PX, H * 0.55, 0, PX, H * 0.55, H * 0.8);
    g.addColorStop(0, rgba(accent, 0.28 * mc.clamp01(frame / 30)));
    g.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    phone(ctx, frame, (1 - mc.ease.expoOut(mc.clamp01(frame / 28))) * H);
    finger(ctx, frame);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'INTRODUCING', { ...label, x: W * 0.08, y: H * 0.4, size: 20 * u, color: '#9aa8ff', at: 14 });
    mc.title(ctx, frame, 'Autoplan', { ...head, x: W * 0.08 - 6 * u, y: H * 0.4 + 92 * u, size: 128 * u, color: '#ffffff', at: 20, frames: 20 });
    mc.title(ctx, frame, 'Your week, planned for you.', { font: 'Manrope Medium', weight: 500, x: W * 0.08, y: H * 0.4 + 176 * u, size: 32 * u, color: '#b9bdc8', entrance: 'fade', at: 34, frames: 16 });
  },
};

const order = [...TASKS].sort((a, b) => a.day - b.day || a.start - b.start);
const rank = new Map(order.map((b, k) => [b.k, k]));
const placed = (b, frame, from) => {
  const k = mc.ease.inOut(mc.clamp01((frame - (8 + rank.get(b.k) * 1.8)) / 16));
  return k;
};

const SORT = 96;
const REPLAN = 66;
const drift = (ctx, k) => {
  const s = 1 + 0.08 * mc.ease.inOut(k);
  ctx.translate(W * 0.56, H * 0.62);
  ctx.scale(s, s);
  ctx.translate(-W * 0.56, -H * 0.62);
};
const sortShot = {
  id: 'sort',
  frames: SORT,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    ctx.save();
    drift(ctx, Math.max(0, frame) / (SORT + REPLAN));
    grid(ctx, mc.clamp01((frame - 4) / 10));
    const live = [];
    for (const b of TASKS) {
      const k = placed(b, frame);
      const p = scatter[b.k];
      const from = chipBox(ctx, b, mix(W * 0.5, p.x, 0.55), mix(H * 0.62, p.y, 0.55));
      const to = slot(b.day, b.start, b.dur);
      const box = lerpBox(from, to, k);
      box.y -= Math.sin(Math.PI * k) * 60 * u;
      live.push([k, b, box]);
    }
    live.sort((a, b) => b[0] - a[0]);
    for (const [k, b, box] of live) block(ctx, b, box, { chip: 1 - mc.smoothstep(0.55, 0.9, k) });
    ctx.restore();
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Every task finds its time.', { ...head, x: G.x, y: H * 0.13, size: 76 * u, at: 10, until: SORT - 4, out: 6 });
  },
};

const board = { k: 99, day: 1, start: 10, dur: 1.5, name: 'Board meeting', color: hue.board };
const moved = (b, frame) => {
  if (b.day === 1 && b.name === 'Design review') return { day: 1, start: mix(10, 11.5, mc.ease.inOut(mc.clamp01((frame - 16) / 14))), lift: 0 };
  if (b.day === 1 && b.name === 'Q3 deck') {
    const k = mc.ease.inOut(mc.clamp01((frame - 22) / 22));
    return { day: mix(1, 4, k), start: mix(11, 8, k), lift: Math.sin(Math.PI * k) * 120 * u };
  }
  return { day: b.day, start: b.start, lift: 0 };
};
const week = (ctx, frame, o = {}) => {
  grid(ctx, 1, 1 - (o.focus ?? 0));
  for (const b of TASKS) {
    const m = moved(b, frame);
    const box = slot(m.day, m.start, b.dur);
    box.y -= m.lift;
    const fade = o.focus && b.name !== 'Deep work' ? 1 - 0.72 * o.focus : 1;
    const glow = o.focus && b.name === 'Deep work' ? o.focus * (0.75 + 0.25 * Math.sin(frame * 0.35)) : 0;
    block(ctx, b, box, { at: m.start, alpha: fade, glow, lock: o.focus && b.name === 'Deep work' ? o.focus : 0 });
  }
  const drop = back(mc.clamp01((frame - 4) / 12));
  const box = slot(board.day, board.start, board.dur);
  box.y = mix(-H * 0.2, box.y, drop);
  block(ctx, board, box, { alpha: o.focus ? 1 - 0.72 * o.focus : 1 });
  if (drop > 0 && frame < 30) {
    ctx.save();
    const s = slot(board.day, board.start, board.dur);
    rr(ctx, s.x - 4 * u, s.y - 4 * u, s.w + 8 * u, s.h + 8 * u, 13 * u);
    ctx.strokeStyle = rgba(ink, 0.25 * (1 - mc.clamp01((frame - 16) / 12)));
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    ctx.restore();
  }
};
const replanShot = {
  id: 'replan',
  frames: REPLAN,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    ctx.save();
    drift(ctx, (SORT + frame) / (SORT + REPLAN));
    week(ctx, frame);
    ctx.restore();
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Plans change.', { ...head, x: G.x, y: H * 0.13, size: 76 * u, at: 2, until: REPLAN - 4, out: 6 });
    mc.title(ctx, frame, 'It replans.', { ...head, x: G.x + 500 * u, y: H * 0.13, size: 76 * u, at: 20, until: REPLAN - 4, out: 6, color: accent });
  },
};

const FOCUS = 60;
const deep = slot(2, 9, 3);
const focusShot = {
  id: 'focus',
  frames: FOCUS,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    const k = mc.ease.inOut(mc.clamp01(frame / 26));
    const s = 1 + 1.15 * k;
    const cx = mix(W / 2, deep.x + deep.w / 2, k);
    const cy = mix(H / 2, deep.y + deep.h / 2, k);
    ctx.save();
    drift(ctx, 1 - k);
    ctx.translate(W * 0.62, H * 0.58);
    ctx.scale(s, s);
    ctx.translate(-mix(W * 0.62, cx, k), -mix(H * 0.58, cy, k));
    week(ctx, REPLAN + frame, { focus: mc.clamp01((frame - 8) / 16) });
    ctx.restore();
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.3);
    g.addColorStop(0, tint('#ffffff', 0, 0));
    g.addColorStop(0, `rgba(243,242,238,${0.95 * k})`);
    g.addColorStop(1, 'rgba(243,242,238,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.3);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'Your focus time', { ...head, x: G.x, y: H * 0.13, size: 76 * u, at: 12, until: FOCUS - 4, out: 6 });
    mc.title(ctx, frame, 'stays yours.', { ...head, x: G.x, y: H * 0.13 + 84 * u, size: 76 * u, at: 20, until: FOCUS - 4, out: 6, color: hue.violet });
  },
};

const STAT = 54;
const statShot = {
  id: 'stat',
  frames: STAT,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, accent);
    const n = Math.round(6 * mc.ease.out(mc.clamp01((frame - 2) / 22)));
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    font(ctx, 300 * u, 'Manrope Heavy');
    ctx.fillText(`${n} hours`, W / 2, H * 0.56);
  },
  overlay: (ctx, frame) => {
    mc.title(ctx, frame, 'back in your week, every week.', { font: 'Manrope Medium', weight: 500, x: W / 2, y: H * 0.7, align: 'center', size: 40 * u, color: '#ffffff', entrance: 'fade', at: 14, frames: 14, alpha: 0.9 });
  },
};

const BREATH = 8;
const breathShot = { id: 'breath', frames: BREATH, local: true, look, draw: nothing, underlay: (ctx) => fill(ctx, paper) };

const LOCK = 108;
const mark = (ctx, x, y, s, frame) => {
  const k = mc.ease.out(mc.clamp01(frame / 16));
  ctx.save();
  ctx.translate(x + s / 2, y + s / 2);
  ctx.scale(mix(0.6, 1, back(mc.clamp01(frame / 16))), mix(0.6, 1, back(mc.clamp01(frame / 16))));
  ctx.translate(-(x + s / 2), -(y + s / 2));
  ctx.globalAlpha = k;
  rr(ctx, x, y, s, s, s * 0.28);
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, accent);
  g.addColorStop(1, hue.violet);
  ctx.fillStyle = g;
  ctx.fill();
  const p = mc.clamp01((frame - 10) / 14);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = s * 0.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const pts = [[0.27, 0.53], [0.44, 0.69], [0.74, 0.36]];
  const len = [Math.hypot(0.17, 0.16), Math.hypot(0.3, 0.33)];
  const total = len[0] + len[1];
  let left = mc.ease.inOut(p) * total;
  ctx.beginPath();
  ctx.moveTo(x + pts[0][0] * s, y + pts[0][1] * s);
  for (let k2 = 0; k2 < 2 && left > 0; k2 += 1) {
    const t = Math.min(1, left / len[k2]);
    ctx.lineTo(x + mix(pts[k2][0], pts[k2 + 1][0], t) * s, y + mix(pts[k2][1], pts[k2 + 1][1], t) * s);
    left -= len[k2];
  }
  if (p > 0) ctx.stroke();
  ctx.restore();
};
const lockShot = {
  id: 'lockup',
  frames: LOCK,
  local: true,
  look,
  draw: nothing,
  post,
  underlay: (ctx, frame) => {
    fill(ctx, paper);
    font(ctx, 120 * u, 'Manrope Heavy');
    const word = ctx.measureText('plotwell').width;
    const s = 118 * u;
    const gap = 30 * u;
    const x = W / 2 - (s + gap + word) / 2;
    mark(ctx, x, H * 0.4 - s / 2, s, frame);
  },
  overlay: (ctx, frame) => {
    const ctxWord = 120 * u;
    font(ctx, ctxWord, 'Manrope Heavy');
    const word = ctx.measureText('plotwell').width;
    const s = 118 * u;
    const gap = 30 * u;
    const x = W / 2 - (s + gap + word) / 2;
    mc.title(ctx, frame, 'plotwell', { font: 'Manrope Heavy', weight: 800, x: x + s + gap, y: H * 0.4, size: ctxWord, tracking: -0.04, color: ink, entrance: 'rise', stagger: 0.6, frames: 16, at: 8 });
    mc.title(ctx, frame, 'Autoplan. New in Plotwell 4.', { font: 'Manrope Medium', weight: 500, x: W / 2, y: H * 0.6, align: 'center', size: 38 * u, color: ink, entrance: 'fade', at: 26, frames: 16 });
    mc.title(ctx, frame, 'FREE ON IOS AND ANDROID', { ...label, x: W / 2, y: H * 0.68, align: 'center', size: 20 * u, color: accent, at: 38 });
  },
};

const film = mc.edit({
  width: W,
  height: H,
  fps,
  brand,
  shots: [pileShot, clashShot, revealShot, sortShot, replanShot, focusShot, statShot, breathShot, lockShot],
  transitions: {
    clash: { kind: 'smash', frames: 10 },
    reveal: { kind: 'zoom', frames: 14, at: [(button.x + button.w / 2) / W, (button.y + button.h / 2) / H] },
    sort: { kind: 'continue' },
    replan: { kind: 'continue' },
    focus: { kind: 'smash', frames: 10 },
  },
});

export default film;
