export type FormatName = 'landscape' | 'square' | 'portrait' | 'vertical';

export type Format = { name: FormatName; width: number; height: number };

export const FORMATS: Record<FormatName, Format> = {
  landscape: { name: 'landscape', width: 1920, height: 1080 },
  square: { name: 'square', width: 1080, height: 1080 },
  portrait: { name: 'portrait', width: 1080, height: 1350 },
  vertical: { name: 'vertical', width: 1080, height: 1920 },
};

export type Insets = { top: number; right: number; bottom: number; left: number };

export type PlatformName = 'x' | 'linkedin' | 'youtube' | 'shorts' | 'reels' | 'instagram' | 'tiktok' | 'producthunt' | 'site';

export type Platform = {
  name: PlatformName;
  label: string;
  maxSeconds: number;
  ideal: readonly [number, number];
  formats: readonly FormatName[];
  safe: Partial<Record<FormatName, Insets>>;
  autoplayMuted: boolean;
};

const none: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const vertical: Insets = { top: 0.1, right: 0.12, bottom: 0.2, left: 0.06 };

export const PLATFORMS: Record<PlatformName, Platform> = {
  x: { name: 'x', label: 'X', maxSeconds: 140, ideal: [20, 60], formats: ['landscape', 'square', 'portrait', 'vertical'], safe: { landscape: none, square: none, portrait: none, vertical: { ...vertical, top: 0.06 } }, autoplayMuted: true },
  linkedin: { name: 'linkedin', label: 'LinkedIn', maxSeconds: 600, ideal: [30, 90], formats: ['landscape', 'square', 'portrait', 'vertical'], safe: { landscape: none, square: none, portrait: none, vertical }, autoplayMuted: true },
  youtube: { name: 'youtube', label: 'YouTube', maxSeconds: 43200, ideal: [60, 180], formats: ['landscape'], safe: { landscape: { top: 0, right: 0, bottom: 0.1, left: 0 } }, autoplayMuted: false },
  shorts: { name: 'shorts', label: 'YouTube Shorts', maxSeconds: 180, ideal: [15, 45], formats: ['vertical'], safe: { vertical: { top: 0.1, right: 0.14, bottom: 0.22, left: 0.06 } }, autoplayMuted: false },
  reels: { name: 'reels', label: 'Instagram Reels', maxSeconds: 180, ideal: [15, 45], formats: ['vertical', 'portrait'], safe: { vertical: { top: 0.14, right: 0.12, bottom: 0.35, left: 0.06 }, portrait: { top: 0.05, right: 0.05, bottom: 0.1, left: 0.05 } }, autoplayMuted: true },
  instagram: { name: 'instagram', label: 'Instagram feed', maxSeconds: 3600, ideal: [15, 60], formats: ['portrait', 'square', 'landscape'], safe: { portrait: none, square: none, landscape: none }, autoplayMuted: true },
  tiktok: { name: 'tiktok', label: 'TikTok', maxSeconds: 600, ideal: [15, 45], formats: ['vertical'], safe: { vertical: { top: 0.08, right: 0.16, bottom: 0.25, left: 0.06 } }, autoplayMuted: false },
  producthunt: { name: 'producthunt', label: 'Product Hunt', maxSeconds: 180, ideal: [30, 90], formats: ['landscape'], safe: { landscape: none }, autoplayMuted: true },
  site: { name: 'site', label: 'Website hero', maxSeconds: 600, ideal: [10, 60], formats: ['landscape', 'square', 'portrait', 'vertical'], safe: { landscape: none, square: none, portrait: none, vertical: none }, autoplayMuted: true },
};

export const EDGE_MARGIN = 0.035;

export const safeRect = (format: Format, platforms: readonly PlatformName[], margin = EDGE_MARGIN): { x: number; y: number; w: number; h: number } => {
  const inset = { top: margin, right: margin, bottom: margin, left: margin };
  for (const p of platforms) {
    const s = PLATFORMS[p].safe[format.name];
    if (!s) continue;
    inset.top = Math.max(inset.top, s.top);
    inset.right = Math.max(inset.right, s.right);
    inset.bottom = Math.max(inset.bottom, s.bottom);
    inset.left = Math.max(inset.left, s.left);
  }
  const x = format.width * inset.left;
  const y = format.height * inset.top;
  return { x, y, w: format.width * (1 - inset.left - inset.right), h: format.height * (1 - inset.top - inset.bottom) };
};
