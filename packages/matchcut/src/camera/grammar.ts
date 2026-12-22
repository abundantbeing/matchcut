import { clamp01, ease, mix } from '../math/ease.js';
import { hash } from '../math/hash.js';
import { add, type V3 } from '../math/vec.js';
import { aim, basis, FOCAL_50MM_1080, orbit, project, projectedSize, shake, breathe, type Cam } from './camera.js';
import type { Move } from './moves.js';

export const MOVE_NAMES = ['hold', 'drift', 'orbit', 'orbit-fast', 'push-in', 'creep', 'crash-zoom', 'dutch', 'crane-back', 'pull-out', 'rise', 'rush-through', 'fly-by', 'shake'] as const;

export type MoveName = (typeof MOVE_NAMES)[number];

export type ShotMoveOptions = {
  target?: V3;
  distance?: number;
  start?: number;
  frames: number;
  seed?: number;
  lift?: number;
  side?: number;
  lens?: number;
  screen?: number;
  hit?: number;
};

export const shotMove = (name: MoveName, o: ShotMoveOptions): Move => {
  const target = o.target ?? [0, 0, 0];
  const dist = o.distance ?? 4;
  const start = o.start ?? 0;
  const seed = o.seed ?? 1;
  const side = o.side ?? (hash(seed, 1, 41) - 0.5) * 1.1;
  const height = o.lift ?? (hash(seed, 2, 41) - 0.35) * dist * 0.35;
  const focal = FOCAL_50MM_1080 * ((o.screen ?? 1080) / 1080) * (o.lens ?? 1);
  const dir = hash(seed, 3, 41) < 0.5 ? -1 : 1;
  const u = (frame: number) => clamp01((frame - start) / Math.max(1, o.frames));
  const base = (angle: number, r: number, h: number, extra: Partial<Cam> = {}): Cam => aim(orbit(target, r, angle, h), target, { focal, ...extra });
  switch (name) {
    case 'hold':
      return (f) => breathe(base(side, dist, height), f, 0.6);
    case 'drift':
      return (f) => breathe(base(side + dir * 0.22 * ease.glide(u(f)), dist * (1 - 0.06 * u(f)), height), f, 0.8);
    case 'orbit':
      return (f) => base(side + dir * (0.45 + 0.35 * hash(seed, 4, 41)) * ease.inOut(u(f)), dist, height);
    case 'orbit-fast':
      return (f) => base(side + dir * (1.6 + 0.8 * hash(seed, 4, 41)) * ease.inOut(u(f)), dist * (1 - 0.15 * Math.sin(Math.PI * u(f))), height);
    case 'push-in':
      return (f) => base(side, dist * mix(ease.out(u(f)), 1, 0.55), height * (1 - 0.4 * u(f)));
    case 'creep':
      return (f) => base(side + dir * 0.06 * u(f), dist * (1 - 0.14 * u(f)), height);
    case 'crash-zoom':
      return (f) => {
        const k = ease.expoOut(clamp01(u(f) / 0.25));
        return shake(base(side, dist, height, { focal: focal * mix(k, 1, 2.3) }), f, start + 1, 0.7, 14);
      };
    case 'dutch':
      return (f) => base(side, dist * (1 - 0.18 * ease.inOut(u(f))), height, { roll: dir * mix(ease.inOut(u(f)), 0.05, 0.2) });
    case 'crane-back':
      return (f) => base(side + dir * 0.15 * u(f), dist * mix(ease.inOut(u(f)), 0.6, 1.25), height + dist * 0.45 * ease.inOut(u(f)));
    case 'pull-out':
      return (f) => base(side, dist * mix(ease.out(u(f)), 0.45, 1.35), height);
    case 'rise':
      return (f) => base(side, dist, mix(ease.inOut(u(f)), -dist * 0.35, dist * 0.55));
    case 'rush-through':
      return (f) => {
        const k = ease.expoIn(u(f));
        const cam = base(side, dist, height);
        const fwd = [target[0] - cam.pos[0], target[1] - cam.pos[1], target[2] - cam.pos[2]] as V3;
        return { ...cam, pos: add(cam.pos, [fwd[0] * k * 1.2, fwd[1] * k * 1.2, fwd[2] * k * 1.2]) };
      };
    case 'fly-by':
      return (f) => {
        const k = ease.inOut(u(f));
        return base(side + dir * mix(k, -0.9, 0.9), dist * (0.55 + 0.45 * Math.abs(k * 2 - 1)), height * 0.5);
      };
    case 'shake':
      return (f) => shake(base(side, dist * 0.9, height), f, start + (o.hit ?? 1), 1.4, 22);
  }
};

export const onScreen = (cam: Cam, point: V3, radius: number, width = 1920, height = 1080): readonly [number, number, number] => {
  const b = basis(cam, width, height);
  const p = project(b, point);
  if (!p) return [0.5, 0.5, 0.3];
  return [Math.min(1, Math.max(0, p[0] / width)), Math.min(1, Math.max(0, p[1] / height)), Math.max(0.02, (2 * projectedSize(b, radius, p[2])) / height)];
};
