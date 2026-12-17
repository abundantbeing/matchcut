export type Ease = (t: number) => number;

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number): number => clamp(v, 0, 1);
export const mix = (t: number, a: number, b: number): number => a + (b - a) * t;
export const invMix = (v: number, a: number, b: number): number => (b === a ? 0 : (v - a) / (b - a));
export const remap = (v: number, a: number, b: number, c: number, d: number): number => mix(clamp01(invMix(v, a, b)), c, d);
export const smoothstep = (a: number, b: number, v: number): number => {
  const t = clamp01(invMix(v, a, b));
  return t * t * (3 - 2 * t);
};
export const frac = (v: number): number => v - Math.floor(v);

export const ease = {
  linear: ((t) => clamp01(t)) as Ease,
  in: ((t) => clamp01(t) ** 3) as Ease,
  out: ((t) => 1 - (1 - clamp01(t)) ** 3) as Ease,
  inOut: ((t) => {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  }) as Ease,
  expoIn: ((t) => {
    const x = clamp01(t);
    return x === 0 ? 0 : 2 ** (10 * x - 10);
  }) as Ease,
  expoOut: ((t) => {
    const x = clamp01(t);
    return x === 1 ? 1 : 1 - 2 ** (-10 * x);
  }) as Ease,
  expoInOut: ((t) => {
    const x = clamp01(t);
    if (x === 0 || x === 1) return x;
    return x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2;
  }) as Ease,
  glide: ((t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t))) as Ease,
  settle: ((t) => {
    const x = clamp01(t);
    const c1 = 1.20158;
    const c3 = c1 + 1;
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
  }) as Ease,
} as const;

export type EaseName = keyof typeof ease;

export const at = (frame: number, start: number, duration: number, curve: Ease = ease.inOut): number =>
  curve(duration <= 0 ? (frame >= start ? 1 : 0) : (frame - start) / duration);

export const logScale = (t: number, from: number, to: number): number =>
  Math.exp(mix(t, Math.log(Math.max(from, 1e-6)), Math.log(Math.max(to, 1e-6))));

export const steadyTurn = (t: number, speed: number, rampFrames: number): number =>
  speed * (t - rampFrames * (1 - Math.exp(-Math.max(t, 0) / Math.max(rampFrames, 1e-6))));

export const onTwos = (frame: number, step = 2): number => Math.floor(frame / step) * step;

export type Key = { at: number; value: number; ease?: Ease };

export const keys = (frame: number, list: readonly Key[]): number => {
  if (!list.length) return 0;
  if (frame <= list[0].at) return list[0].value;
  for (let i = 1; i < list.length; i += 1) {
    const a = list[i - 1];
    const b = list[i];
    if (frame <= b.at) return mix((b.ease ?? ease.inOut)(invMix(frame, a.at, b.at)), a.value, b.value);
  }
  return list[list.length - 1].value;
};
