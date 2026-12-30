import { contrast, hueDistance, lighten, mixRgb, parseHex, toHex, toHsl, withLightness, type RGB } from '../math/color.js';
import { MAT } from '../field/field.js';

export type BrandColors = { bg: string; ink: string; primary: string; accent: string; danger: string };

export type Portal = { shape: 'rect'; x: number; y: number; w: number; h: number; radius?: number } | { shape: 'circle'; x: number; y: number; r: number };

export type Brand = {
  name: string;
  tagline?: string;
  url?: string;
  colors: BrandColors;
  fonts: { display: string; mono: string; body?: string | null };
  assets: { mark?: string | null; wordmark?: string | null; icon?: string | null; og?: string | null };
  mark?: { portal?: Portal | null; w?: number; h?: number };
};

export const neutralBrand: Brand = {
  name: 'Untitled',
  colors: { bg: '#07080C', ink: '#F2F3F5', primary: '#7C8CFF', accent: '#46E0C8', danger: '#FF5A6A' },
  fonts: { display: 'Space Grotesk', mono: 'Space Mono', body: 'Inter' },
  assets: {},
};

export type Levels = readonly [back: RGB, front: RGB, bright: RGB, hot: RGB];

export type Palette = {
  bg: RGB;
  ink: RGB;
  primary: RGB;
  accent: RGB;
  danger: RGB;
  mats: Record<number, Levels>;
};

const levels = (bg: RGB, color: RGB): Levels => [mixRgb(0.3, bg, color), mixRgb(0.64, bg, color), color, lighten(color, 0.58)];

export const palette = (brand: Brand = neutralBrand): Palette => {
  const bg = parseHex(brand.colors.bg);
  const ink = parseHex(brand.colors.ink);
  const primary = parseHex(brand.colors.primary);
  const accent = parseHex(brand.colors.accent);
  const danger = parseHex(brand.colors.danger);
  const grid = mixRgb(0.5, bg, withLightness(primary, 0.32));
  const deep = mixRgb(0.6, bg, withLightness(primary, Math.min(0.28, toHsl(primary)[2])));
  const glass = mixRgb(0.5, ink, primary);
  return {
    bg,
    ink,
    primary,
    accent,
    danger,
    mats: {
      [MAT.none]: levels(bg, mixRgb(0.5, bg, ink)),
      [MAT.brand]: levels(bg, primary),
      [MAT.danger]: levels(bg, danger),
      [MAT.ink]: levels(bg, ink),
      [MAT.accent]: levels(bg, accent),
      [MAT.grid]: levels(bg, grid),
      [MAT.deep]: levels(bg, deep),
      [MAT.glass]: levels(bg, glass),
    },
  };
};

export type BrandIssue = { level: 'error' | 'warn'; field: string; message: string };

export const checkBrand = (brand: Brand): BrandIssue[] => {
  const issues: BrandIssue[] = [];
  const color = (k: keyof BrandColors): RGB | null => {
    try {
      return parseHex(brand.colors[k]);
    } catch {
      issues.push({ level: 'error', field: `colors.${k}`, message: `${brand.colors[k]} is not a hex colour` });
      return null;
    }
  };
  const bg = color('bg');
  const ink = color('ink');
  const primary = color('primary');
  const accent = color('accent');
  const danger = color('danger');
  if (bg && ink && contrast(bg, ink) < 7) issues.push({ level: 'warn', field: 'colors.ink', message: `ink on bg is ${contrast(bg, ink).toFixed(1)}:1; captions need 7:1 to read on a phone` });
  if (bg && primary && contrast(bg, primary) < 3) issues.push({ level: 'warn', field: 'colors.primary', message: `primary on bg is ${contrast(bg, primary).toFixed(1)}:1; under 3:1 the brand will not glow (try ${toHex(lighten(primary, 0.35))})` });
  if (bg && toHsl(bg)[2] > 0.45) issues.push({ level: 'warn', field: 'colors.bg', message: 'a light ground: light-field looks glow on dark grounds; use the darkest brand colour, or a near-black tinted by primary' });
  if (primary && accent && hueDistance(primary, accent) < 40) issues.push({ level: 'warn', field: 'colors.accent', message: 'accent sits within 40 degrees of primary; what is happening now will not stand out' });
  if (primary && danger && hueDistance(primary, danger) < 25) issues.push({ level: 'warn', field: 'colors.danger', message: 'danger is close to primary; a break will not read as a break' });
  if (!brand.name || brand.name === neutralBrand.name) issues.push({ level: 'warn', field: 'name', message: 'no product name' });
  if (!brand.assets?.mark && !brand.assets?.wordmark) issues.push({ level: 'warn', field: 'assets', message: 'no mark or wordmark: the lockup will set the name in the display face' });
  return issues;
};

export type BrandInput = Omit<Partial<Brand>, 'colors' | 'fonts' | 'assets'> & {
  colors?: Partial<BrandColors>;
  fonts?: Partial<Brand['fonts']>;
  assets?: Partial<Brand['assets']>;
};

const defined = <T extends object>(o: T | undefined): Partial<T> => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined)) as Partial<T>;

export const mergeBrand = (partial: BrandInput): Brand => ({
  ...neutralBrand,
  ...partial,
  name: partial.name ?? neutralBrand.name,
  colors: { ...neutralBrand.colors, ...defined(partial.colors) },
  fonts: { ...neutralBrand.fonts, ...defined(partial.fonts) },
  assets: { ...neutralBrand.assets, ...defined(partial.assets) },
});
