import { clamp01, ease, mix, steadyTurn, type Ease } from '../math/ease.js';
import { add, mixV, type V3 } from '../math/vec.js';
import { aim, along, blendCam, lookAt, orbit, type Cam } from './camera.js';

export type Move = (frame: number) => Cam;

const progress = (frame: number, start: number, duration: number): number => clamp01((frame - start) / Math.max(duration, 1));

export const hold = (cam: Cam): Move => () => cam;

export const dolly = (opts: { from: Cam; to: Cam; start: number; duration: number; curve?: Ease }): Move =>
  (frame) => blendCam((opts.curve ?? ease.inOut)(progress(frame, opts.start, opts.duration)), opts.from, opts.to);

export const fall = (opts: { target: V3; start: number; duration: number; high: number; low: number; back?: number; tiltDelay?: number }): Move =>
  (frame) => {
    const u = progress(frame, opts.start, opts.duration);
    const k = 1 - (1 - u) ** 3;
    const back = opts.back ?? 8;
    const pos: V3 = [opts.target[0], mix(k, opts.high, opts.low), opts.target[2] - mix(k, back * 0.2, back)];
    const delay = opts.tiltDelay ?? 0.06;
    const tilt = ease.inOut(clamp01((u - delay) / (1 - delay - 0.2)));
    const to = lookAt(pos, opts.target);
    return { pos, yaw: mix(tilt, 0, to.yaw), pitch: mix(tilt, -1.5, to.pitch), roll: -0.07 * Math.sin(Math.PI * u) };
  };

export const orbitAround = (opts: {
  target: V3;
  start: number;
  speed: number;
  radius: [number, number];
  height?: number;
  closeFrames?: number;
  ramp?: number;
  phase?: number;
}): Move =>
  (frame) => {
    const t = frame - opts.start;
    const a = (opts.phase ?? 0) + steadyTurn(t, opts.speed, opts.ramp ?? 15);
    const rho = mix(ease.glide(clamp01(t / (opts.closeFrames ?? 120))), opts.radius[0], opts.radius[1]);
    return aim(orbit(opts.target, rho, a, opts.height ?? 1.2), opts.target);
  };

export const craneBack = (opts: { from: Move; to: Cam; start: number; duration: number; drift?: V3 }): Move =>
  (frame) => {
    const u = ease.inOut(progress(frame, opts.start, opts.duration));
    const after = Math.max(0, frame - opts.start - opts.duration);
    const target = { ...opts.to, pos: add(opts.to.pos, mixV(Math.min(after / 300, 1), [0, 0, 0], opts.drift ?? [0, 0.2, -0.6])) };
    return blendCam(u, opts.from(frame), target);
  };

export const rushThrough = (opts: { from: Move; start: number; duration?: number; distance?: number }): Move =>
  (frame) => {
    const d = opts.duration ?? 15;
    const u = ease.expoIn(progress(frame, opts.start, d));
    return along(opts.from(frame), u * (opts.distance ?? 26));
  };

export const push = (opts: { cam: Cam; start: number; duration: number; distance: number; curve?: Ease }): Move =>
  (frame) => along(opts.cam, (opts.curve ?? ease.expoOut)(progress(frame, opts.start, opts.duration)) * opts.distance);

export const follow = (opts: { from: Move; start: number; duration: number; pitch?: number; lift?: number }): Move =>
  (frame) => {
    const base = opts.from(frame);
    const u = ease.inOut(progress(frame, opts.start, opts.duration));
    return { ...base, pitch: base.pitch - u * (opts.pitch ?? 0.4), pos: add(base.pos, [0, u * (opts.lift ?? 1.5), 0]) };
  };

export const sequence = (parts: readonly { from: number; move: Move; blend?: number }[]): Move =>
  (frame) => {
    let index = 0;
    for (let i = 0; i < parts.length; i += 1) if (frame >= parts[i].from) index = i;
    const current = parts[index].move(frame);
    const blend = parts[index].blend ?? 0;
    if (index === 0 || blend <= 0) return current;
    const t = (frame - parts[index].from) / blend;
    if (t >= 1) return current;
    return blendCam(ease.inOut(t), parts[index - 1].move(frame), current);
  };
