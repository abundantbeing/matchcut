import { ascii, type AsciiOptions } from './ascii.js';
import { dither, pixel, type DitherOptions } from './dither.js';
import { halftone, type HalftoneOptions } from './halftone.js';
import { lines, type LinesOptions } from './lines.js';
import type { Look } from './look.js';
import { smooth, type SmoothOptions } from './smooth.js';

export * from './look.js';
export * from './ascii.js';
export * from './dither.js';
export * from './halftone.js';
export * from './lines.js';
export * from './smooth.js';
export { bayer, threshold, type Threshold } from './bayer.js';
export { GLYPH_ADVANCE, GLYPH_SUB_X, GLYPH_SUB_Y, GLYPH_TABLE } from './glyphs.js';

export type LookSpec =
  | ({ look: 'ascii' } & AsciiOptions)
  | ({ look: 'dither' } & DitherOptions)
  | ({ look: 'pixel' } & DitherOptions)
  | ({ look: 'halftone' } & HalftoneOptions)
  | ({ look: 'lines' } & LinesOptions)
  | ({ look: 'smooth' } & SmoothOptions);

export const LOOK_NAMES = ['ascii', 'dither', 'pixel', 'halftone', 'lines', 'smooth'] as const;

export const makeLook = (spec: LookSpec | Look): Look => {
  if ('paint' in spec) return spec;
  switch (spec.look) {
    case 'ascii':
      return ascii(spec);
    case 'dither':
      return dither(spec);
    case 'pixel':
      return pixel(spec);
    case 'halftone':
      return halftone(spec);
    case 'lines':
      return lines(spec);
    case 'smooth':
      return smooth(spec);
    default:
      throw new Error(`matchcut: unknown look "${(spec as { look: string }).look}". Use one of ${LOOK_NAMES.join(', ')}.`);
  }
};
