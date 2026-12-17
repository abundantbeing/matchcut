import { clamp01, ease, logScale, mix } from '../math/ease.js';
import { hash } from '../math/hash.js';
import { add, cross, dot, mixV, normalize, scale, sub, type V3 } from '../math/vec.js';

export type Cam = {
  pos: V3;
  yaw: number;
  pitch: number;
  roll?: number;
  focal?: number;
  cx?: number;
  cy?: number;
};

export type Basis = {
  pos: V3;
  forward: V3;
  right: V3;
  up: V3;
  focal: number;
  cx: number;
  cy: number;
};

export const FOCAL_50MM_1080 = 1150;

export const focalForMm = (mm: number, height = 1080): number => (mm / 24) * height * 0.511;

export const basis = (cam: Cam, width = 1920, height = 1080): Basis => {
  const cp = Math.cos(cam.pitch);
  const forward: V3 = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp];
  const flatRight: V3 = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
  const flatUp = cross(forward, flatRight);
  const roll = cam.roll ?? 0;
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const right = add(scale(flatRight, cr), scale(flatUp, sr));
  const up = add(scale(flatUp, cr), scale(flatRight, -sr));
  return {
    pos: cam.pos,
    forward,
    right,
    up,
    focal: cam.focal ?? FOCAL_50MM_1080 * (height / 1080),
    cx: cam.cx ?? width / 2,
    cy: cam.cy ?? height / 2,
  };
};

export type Projected = readonly [x: number, y: number, depth: number];

export const project = (b: Basis, p: V3, near = 0.05): Projected | null => {
  const d = sub(p, b.pos);
  const z = dot(d, b.forward);
  if (z <= near) return null;
  return [b.cx + (b.focal * dot(d, b.right)) / z, b.cy - (b.focal * dot(d, b.up)) / z, z];
};

export const projectedSize = (b: Basis, worldSize: number, depth: number): number => (b.focal * worldSize) / Math.max(depth, 1e-6);

export const ray = (b: Basis, sx: number, sy: number): V3 =>
  normalize(add(b.forward, add(scale(b.right, (sx - b.cx) / b.focal), scale(b.up, -(sy - b.cy) / b.focal))));

export const lookAt = (pos: V3, target: V3): { yaw: number; pitch: number } => {
  const d = sub(target, pos);
  return { yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) };
};

export const aim = (pos: V3, target: V3, extra: Partial<Cam> = {}): Cam => ({ pos, ...lookAt(pos, target), ...extra });

export const orbit = (target: V3, radius: number, angle: number, height = 0): V3 => [
  target[0] + Math.sin(angle) * radius,
  target[1] + height,
  target[2] - Math.cos(angle) * radius,
];

const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export const blendCam = (t: number, a: Cam, b: Cam): Cam => ({
  pos: mixV(t, a.pos, b.pos),
  yaw: a.yaw + wrapAngle(b.yaw - a.yaw) * t,
  pitch: mix(t, a.pitch, b.pitch),
  roll: mix(t, a.roll ?? 0, b.roll ?? 0),
  focal: a.focal === undefined && b.focal === undefined ? undefined : logScale(t, a.focal ?? FOCAL_50MM_1080, b.focal ?? FOCAL_50MM_1080),
  cx: a.cx === undefined && b.cx === undefined ? undefined : mix(t, a.cx ?? 960, b.cx ?? 960),
  cy: a.cy === undefined && b.cy === undefined ? undefined : mix(t, a.cy ?? 540, b.cy ?? 540),
});

export const shake = (cam: Cam, frame: number, hitFrame: number, strength = 1, frames = 16): Cam => {
  const t = frame - hitFrame;
  if (t < 0 || t > frames) return cam;
  const decay = (1 - t / frames) ** 2 * strength;
  const j = (k: number) => (hash(Math.floor(frame), k, 911) - 0.5) * 2;
  const focal = cam.focal ?? FOCAL_50MM_1080;
  return {
    ...cam,
    pos: add(cam.pos, [j(1) * 0.18 * decay, j(2) * 0.18 * decay, j(3) * 0.08 * decay]),
    yaw: cam.yaw + j(4) * 0.012 * decay,
    pitch: cam.pitch + j(5) * 0.012 * decay,
    roll: (cam.roll ?? 0) + j(6) * 0.02 * decay,
    focal: focal * (1 + 0.13 * decay * ease.expoOut(clamp01(1 - t / 4))),
  };
};

export const breathe = (cam: Cam, frame: number, amount = 1): Cam => ({
  ...cam,
  pos: add(cam.pos, [Math.sin(frame / 53) * 0.04 * amount, Math.sin(frame / 41 + 1) * 0.03 * amount, 0]),
  roll: (cam.roll ?? 0) + Math.sin(frame / 67) * 0.004 * amount,
});

export const forwardOf = (cam: Cam): V3 => basis(cam).forward;
export const along = (cam: Cam, distance: number): Cam => ({ ...cam, pos: add(cam.pos, scale(forwardOf(cam), distance)) });
