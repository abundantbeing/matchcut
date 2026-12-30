import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { checkBrand, mergeBrand, type Brand, type BrandIssue } from '../brand/brand.js';
import { contrast, hueDistance, luminance, parseHex, toHex, toHsl, type RGB } from '../math/color.js';

export type ScanResult = { brand: Brand; issues: BrandIssue[]; found: { colors: { hex: string; count: number; role?: string }[]; fonts: string[]; assets: string[]; source: string } };

const HEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
const ROLE = /--(?:color-)?(background|bg|foreground|fg|primary|brand|accent|secondary|destructive|danger|error|text|ink)(?:-[a-z0-9]+)?\s*:\s*(#[0-9a-fA-F]{3,6})\b/g;
const FONT = /font-family\s*:\s*([^;}{]+)/g;
const FONT_SHORT = /\bfont\s*:\s*[^;}{]*?\d+(?:px|rem|em|%)(?:\s*\/\s*[\d.]+(?:px|rem|em|%)?)?\s+([^;}{]+)/g;
const FONT_NOTE = /^\s*[-*]?\s*\**(display|headings?|titles?|body|text|mono|code)\**\s*:\s*\**([A-Z][\w .'-]{1,40}?)\**\s*(?:[(,.;]|$)/gim;
const TABLE_ROW = /^\|([^|\n]+)\|\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\s*\|([^|\n]*)\|/gm;
const NEXT_FONT = /import\s*\{([^}]+)\}\s*from\s*['"]next\/font\/google['"]/g;
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'out', 'coverage', '.turbo', '.vercel', 'test', 'tests', '__tests__', 'fixtures', '__fixtures__', 'e2e', 'examples', 'example']);
const ROOT_SUFFIX = /[-_.](?:mono)?(?:repo|root|workspace)$/i;
const TEXT = /\.(css|scss|sass|less|html|tsx|jsx|ts|js|mjs|cjs|json|svg|vue|svelte|astro|md)$/i;
const LOGO = /(logo|mark|wordmark|brand|icon|favicon|og)[^/]*\.(svg|png|webp|jpg|jpeg)$/i;

const walk = (dir: string, out: string[] = [], depth = 0): string[] => {
  if (depth > 6 || out.length > 4000) return out;
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name) || name.startsWith('.')) continue;
    const p = path.join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out, depth + 1);
    else if (s.size < 600_000) out.push(p);
  }
  return out;
};

const normalHex = (h: string): string | null => {
  try {
    return toHex(parseHex(h));
  } catch {
    return null;
  }
};

const saturation = (c: RGB): number => toHsl(c)[1];

export type ColorVotes = Map<string, { count: number; roles: Set<string> }>;

export const vote = (votes: ColorVotes, text: string, weight = 1): void => {
  for (const m of text.matchAll(ROLE)) {
    const hex = normalHex(m[2]);
    if (!hex) continue;
    const v = votes.get(hex) ?? { count: 0, roles: new Set() };
    v.count += 6 * weight;
    v.roles.add(m[1]);
    votes.set(hex, v);
  }
  for (const m of text.matchAll(TABLE_ROW)) {
    const hex = normalHex(m[2]);
    if (!hex) continue;
    const words = `${m[1]} ${m[3]}`.toLowerCase();
    const role = /ground|background|page|paper|canvas/.test(words) ? 'bg' : /\btype\b|\btext\b|ink|line work|lines|body copy/.test(words) ? 'ink' : /accent|action|primary|brand|heat|call/.test(words) ? 'primary' : 'accent';
    const v = votes.get(hex) ?? { count: 0, roles: new Set() };
    v.count += 12 * weight;
    v.roles.add(role);
    votes.set(hex, v);
  }
  for (const m of text.matchAll(HEX)) {
    const hex = normalHex(m[0]);
    if (!hex) continue;
    const v = votes.get(hex) ?? { count: 0, roles: new Set() };
    v.count += weight;
    votes.set(hex, v);
  }
};

const roleOf = (votes: ColorVotes, names: string[]): string | undefined => {
  let best: string | undefined;
  let score = 0;
  for (const [hex, v] of votes) if (names.some((n) => v.roles.has(n)) && v.count > score) ((best = hex), (score = v.count));
  return best;
};

export const pickColors = (votes: ColorVotes): Partial<Brand['colors']> => {
  const list = [...votes.entries()].map(([hex, v]) => ({ hex, rgb: parseHex(hex), count: v.count }));
  if (!list.length) return {};
  const byDark = [...list].sort((a, b) => luminance(a.rgb) - luminance(b.rgb));
  const quiet = list.filter((c) => saturation(c.rgb) < 0.3).sort((a, b) => b.count - a.count);
  const bgRole = roleOf(votes, ['background', 'bg']);
  const bg = bgRole ?? quiet.find((c) => luminance(c.rgb) > 0.75 || luminance(c.rgb) < 0.05)?.hex ?? byDark[0].hex;
  const bgRgb = parseHex(bg);
  const inkRole = roleOf(votes, ['foreground', 'fg', 'text', 'ink']);
  const inkCandidates = list.filter((c) => contrast(c.rgb, bgRgb) >= 7 && saturation(c.rgb) < 0.25).sort((a, b) => b.count - a.count);
  const ink = inkRole && contrast(parseHex(inkRole), bgRgb) >= 4.5 ? inkRole : (inkCandidates[0]?.hex ?? (luminance(bgRgb) > 0.4 ? '#111111' : '#eef1f6'));
  const vivid = list.filter((c) => saturation(c.rgb) > 0.35 && contrast(c.rgb, bgRgb) >= 3).sort((a, b) => b.count - a.count);
  const primary = roleOf(votes, ['primary', 'brand']) ?? vivid[0]?.hex;
  const pRgb = primary ? parseHex(primary) : null;
  const accent = roleOf(votes, ['accent', 'secondary']) ?? vivid.find((c) => !pRgb || hueDistance(c.rgb, pRgb) >= 40)?.hex ?? list.filter((c) => c.hex !== primary && saturation(c.rgb) > 0.2 && contrast(c.rgb, bgRgb) >= 2).sort((a, b) => b.count - a.count)[0]?.hex;
  const danger = roleOf(votes, ['destructive', 'danger', 'error']) ?? vivid.find((c) => { const h = toHsl(c.rgb)[0]; return (h < 20 || h > 340) && (!pRgb || hueDistance(c.rgb, pRgb) >= 25); })?.hex;
  return Object.fromEntries(Object.entries({ bg, ink, primary, accent, danger }).filter(([, v]) => v)) as Partial<Brand['colors']>;
};

const fontsIn = (text: string, into: Map<string, number>): void => {
  for (const m of text.matchAll(FONT_NOTE)) {
    const name = m[2].trim();
    const role = m[1].toLowerCase();
    into.set(name, (into.get(name) ?? 0) + (/display|head|title/.test(role) ? 8 : /mono|code/.test(role) ? 2 : 5));
  }
  for (const m of [...text.matchAll(FONT), ...text.matchAll(FONT_SHORT)])
    for (const raw of m[1].split(',')) {
      const name = raw.trim().replace(/^['"]|['"]$/g, '');
      if (!name || /^(inherit|initial|var\(|system-ui|-apple|sans-serif|serif|monospace|ui-|BlinkMac|Segoe|Helvetica|Arial)/i.test(name)) continue;
      into.set(name, (into.get(name) ?? 0) + 1);
    }
  for (const m of text.matchAll(NEXT_FONT))
    for (const raw of m[1].split(',')) {
      const name = raw.trim().replace(/_/g, ' ');
      if (name) into.set(name, (into.get(name) ?? 0) + 3);
    }
};

const isMono = (f: string) => /mono|code|courier|consol/i.test(f);

const finish = (name: string | undefined, tagline: string | undefined, url: string | undefined, votes: ColorVotes, fonts: Map<string, number>, assets: string[], source: string): ScanResult => {
  const ranked = [...fonts.entries()].sort((a, b) => b[1] - a[1]).map(([f]) => f);
  const mono = ranked.find(isMono);
  const display = ranked.find((f) => !isMono(f));
  const find = (re: RegExp) => assets.find((a) => re.test(path.basename(a)));
  const brand = mergeBrand({
    name,
    tagline,
    url,
    colors: pickColors(votes),
    fonts: { display, body: ranked.find((f) => !isMono(f) && f !== display) ?? display, mono },
    assets: { mark: find(/(mark|logo-?mark|icon)\.(svg|png)$/i) ?? find(/logo\.(svg|png)$/i), wordmark: find(/wordmark|logo-?type|logo-?full/i), icon: find(/favicon|apple-touch|icon/i), og: find(/og|opengraph|social/i) },
  });
  const colors = [...votes.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 16).map(([hex, v]) => ({ hex, count: v.count, role: [...v.roles][0] }));
  const picked = pickColors(votes);
  const issues = checkBrand(brand);
  for (const role of ['bg', 'ink', 'primary', 'accent', 'danger'] as const)
    if (!picked[role]) issues.push({ level: 'warn', field: `colors.${role}`, message: `not found in the brand; ${brand.colors[role]} is a stand-in. Set it by hand, or leave it out of the film` });
  const kept = new Set(Object.values(brand.colors).map((c) => c.toLowerCase()));
  for (const [hex, v] of votes)
    if (v.count >= 12 && !kept.has(hex.toLowerCase())) issues.push({ level: 'warn', field: 'colors', message: `${hex} is in the brand's colour notes but has no role here; keep it in brand.json yourself if the film uses it` });
  return { brand, issues, found: { colors, fonts: ranked.slice(0, 8), assets, source } };
};

export const scanRepo = (dir: string): ScanResult => {
  const root = path.resolve(dir);
  if (!existsSync(root)) throw new Error(`${dir}: no such folder`);
  const files = walk(root);
  const votes: ColorVotes = new Map();
  const fonts = new Map<string, number>();
  let name: string | undefined;
  let tagline: string | undefined;
  let url: string | undefined;
  const pkg = path.join(root, 'package.json');
  if (existsSync(pkg)) {
    const p = JSON.parse(readFileSync(pkg, 'utf8')) as { name?: string; description?: string; homepage?: string };
    name = p.name?.replace(/^@[^/]+\//, '').replace(ROOT_SUFFIX, '');
    tagline = p.description;
    url = p.homepage;
  }
  for (const f of files) {
    if (!TEXT.test(f)) continue;
    const rel = path.relative(root, f);
    const weight = /\.(css|scss|sass|less)$|tailwind|theme|tokens|brand|globals/i.test(rel) ? 3 : /\.svg$/i.test(f) && LOGO.test(f) ? 4 : 1;
    const text = readFileSync(f, 'utf8');
    vote(votes, text, weight);
    fontsIn(text, fonts);
  }
  if (!name) {
    for (const f of files) {
      if (!/\.(md|html)$/i.test(f)) continue;
      const text = readFileSync(f, 'utf8');
      const found = /\.md$/i.test(f) && /brand/i.test(path.basename(f)) ? /^#\s+(.+?)(?:\s+brand(?:\s+guide)?)?\s*$/im.exec(text)?.[1] : /\.html$/i.test(f) ? /<title>([^<:|–-]+)/i.exec(text)?.[1] : undefined;
      if (found?.trim()) {
        name = found.trim();
        break;
      }
    }
  }
  const assets = files.filter((f) => LOGO.test(f)).map((f) => path.relative(root, f)).slice(0, 24);
  return finish(name, tagline, url, votes, fonts, assets, root);
};

export const scanUrl = async (url: string): Promise<ScanResult> => {
  const res = await fetch(url, { headers: { 'user-agent': 'matchcut-brand-scan' } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const html = await res.text();
  const votes: ColorVotes = new Map();
  const fonts = new Map<string, number>();
  vote(votes, html, 2);
  fontsIn(html, fonts);
  const meta = (key: string) => html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]+content=["']([^"']+)`, 'i'))?.[1];
  const theme = meta('theme-color');
  if (theme) vote(votes, `--primary: ${theme};`, 2);
  const sheets = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)/gi)].map((m) => new URL(m[1], url).href).slice(0, 4);
  for (const s of sheets) {
    try {
      const css = await (await fetch(s)).text();
      vote(votes, css, 3);
      fontsIn(css, fonts);
    } catch {
      continue;
    }
  }
  const icons = [...html.matchAll(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)/gi)].map((m) => new URL(m[1], url).href);
  const og = meta('og:image');
  const assets = [...icons, ...(og ? [new URL(og, url).href] : [])];
  const title = meta('og:site_name') ?? meta('og:title') ?? html.match(/<title>([^<]+)/i)?.[1]?.split(/[|\-–·]/)[0]?.trim();
  return finish(title, meta('description') ?? meta('og:description'), url, votes, fonts, assets, url);
};
