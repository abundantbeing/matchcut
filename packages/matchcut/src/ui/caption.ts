import { MAT, type Entrance, type Field, type LabelFont } from '../field/field.js';
import { clamp01, ease, type EaseName } from '../math/ease.js';
import { typeScale, type TypeRole } from './ui.js';

export type TypeSystemOptions = {
  fps?: number;
  entrance?: Entrance;
  duration?: number;
  stagger?: number;
  exit?: number;
  curve?: EaseName;
  font?: LabelFont;
  weight?: number;
};

export type CaptionOptions = {
  at: number;
  until?: number;
  role?: TypeRole;
  size?: number;
  mat?: number;
  align?: 'left' | 'center' | 'right';
  alpha?: number;
  knockout?: number;
  accentMat?: number;
};

export type TypeSystem = Required<TypeSystemOptions> & {
  caption: (f: Field, frame: number, x: number, y: number, text: string, o: CaptionOptions) => void;
  settled: (text: string, at: number) => number;
  holdFrames: (text: string) => number;
};

export const READ_BASE = 0.8;
export const READ_PER_WORD = 0.25;

const wordsOf = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

export const ACCENT = /^\*(.+)\*([.,!?;:]*)$/;

export const accented = (text: string): { text: string; accents: number[] } => {
  const accents: number[] = [];
  const words = text.split(' ').map((w, k) => {
    const m = ACCENT.exec(w);
    if (!m) return w;
    accents.push(k);
    return m[1] + m[2];
  });
  return { text: words.join(' '), accents };
};

export const typeSystem = (o: TypeSystemOptions = {}): TypeSystem => {
  const sys: Required<TypeSystemOptions> = {
    fps: o.fps ?? 30,
    entrance: o.entrance ?? 'wipe',
    duration: o.duration ?? 0.6,
    stagger: o.stagger ?? 0.05,
    exit: o.exit ?? 0.6,
    curve: o.curve ?? 'expoOut',
    font: o.font ?? 'display',
    weight: o.weight ?? 700,
  };
  const curve = ease[sys.curve];
  const settled = (text: string, at: number): number => at + Math.round((sys.duration + sys.stagger * Math.max(0, wordsOf(text) - 1)) * sys.fps);
  const holdFrames = (text: string): number => Math.round((READ_BASE + READ_PER_WORD * wordsOf(text)) * sys.fps);
  const caption = (f: Field, frame: number, x: number, y: number, text: string, c: CaptionOptions): void => {
    if (frame < c.at) return;
    const marked = accented(text);
    const words = marked.text.split(' ');
    const out = c.until ?? Infinity;
    const leave = sys.duration * sys.exit;
    const reveal = words.map((_, k) => {
      const start = c.at + k * sys.stagger * sys.fps;
      const inn = curve(clamp01((frame - start) / (sys.duration * sys.fps)));
      if (frame < out) return inn;
      const gone = clamp01((frame - out - k * sys.stagger * sys.exit * sys.fps) / Math.max(1, leave * sys.fps));
      return inn * (1 - ease.in(gone));
    });
    if (reveal.every((p) => p <= 0)) return;
    const role = c.role ?? 'title';
    f.labels.push({
      x,
      y,
      text: marked.text,
      mat: c.mat ?? MAT.ink,
      size: c.size ?? typeScale(f.height)[role],
      align: c.align ?? 'center',
      alpha: c.alpha ?? 1,
      knockout: c.knockout ?? 0,
      font: sys.font,
      weight: sys.weight,
      reveal,
      entrance: sys.entrance,
      ...(marked.accents.length ? { accents: marked.accents, accentMat: c.accentMat ?? MAT.accent } : {}),
    });
  };
  return { ...sys, caption, settled, holdFrames };
};
