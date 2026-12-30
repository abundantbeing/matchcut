import type { StoryboardManifest } from './storyboard.js';

const hex = (c: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(c.trim());
  const v = m ? parseInt(m[1], 16) : 0;
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

const luminance = (c: string): number => {
  const lin = hex(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
};

const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const mix = (a: string, b: string, t: number): string => {
  const [p, q] = [hex(a), hex(b)];
  return '#' + p.map((v, k) => Math.round(v + (q[k] - v) * t).toString(16).padStart(2, '0')).join('');
};

export const pageColors = (look: { bg: string; ink: string; accent: string }) => {
  const accent = contrast(look.accent, look.bg) >= 3 ? look.accent : look.ink;
  const onAccent = contrast('#ffffff', accent) >= contrast('#111111', accent) ? '#ffffff' : '#111111';
  let muted = mix(look.ink, look.bg, 0.38);
  for (let t = 0.38; t > 0 && contrast(muted, look.bg) < 4.6; t -= 0.04) muted = mix(look.ink, look.bg, t);
  return { bg: look.bg, ink: look.ink, accent, onAccent, muted, line: mix(look.ink, look.bg, 0.82), field: mix(look.ink, look.bg, 0.95) };
};

const css = (s: string): string => s.replace(/[^\w\s-]/g, '');

const face = (family: string, file?: string): string => (file ? `@font-face{font-family:"${family}";src:url("${file}");font-display:swap}` : '');

export const storyboardPage = (m: StoryboardManifest): string => {
  const c = pageColors(m.look);
  const display = m.look.displayFile ? 'SBDisplay' : css(m.look.displayFont ?? '');
  const body = m.look.bodyFile ? 'SBBody' : css(m.look.bodyFont ?? '');
  const data = JSON.stringify(m).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${m.title.replace(/[<&]/g, ' ')} storyboard</title>
<style>
${face('SBDisplay', m.look.displayFile)}${face('SBBody', m.look.bodyFile)}
:root{--bg:${c.bg};--ink:${c.ink};--accent:${c.accent};--on-accent:${c.onAccent};--muted:${c.muted};--line:${c.line};--field:${c.field};--display:${display ? `"${display}",` : ''}ui-sans-serif,system-ui,sans-serif;--body:${body ? `"${body}",` : ''}ui-sans-serif,system-ui,sans-serif;--mono:ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
*{box-sizing:border-box;min-width:0}
html{background:var(--bg);color:var(--ink);color-scheme:${luminance(c.bg) > 0.4 ? 'light' : 'dark'}}
body{margin:0;font:400 17px/1.5 var(--body);padding-bottom:40px}
::selection{background:var(--accent);color:var(--on-accent)}
.w{width:min(1180px,100% - 40px);margin-inline:auto}
h1,h2{font-family:var(--display);font-weight:700;line-height:1.02;letter-spacing:-.02em;margin:0;text-wrap:balance}
h1{font-size:clamp(36px,6vw,72px)}
h2{font-size:clamp(24px,3vw,34px)}
p{margin:0;text-wrap:pretty}
.dim{color:var(--muted)}
.num{font-family:var(--mono);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
button,textarea{font:inherit;color:inherit}
button{min-height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--field);cursor:pointer;font-weight:600;touch-action:manipulation}
button:hover{background:var(--line)}
button:focus-visible,textarea:focus-visible,video:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
button[aria-pressed=true]{background:var(--accent);color:var(--on-accent)}
button.go{background:var(--accent);color:var(--on-accent)}
header{padding:44px 0 26px;display:grid;gap:16px}
header .meta{display:flex;flex-wrap:wrap;gap:6px 22px}
.stage{position:relative;background:#000;width:min(1180px,100% - 40px,(100vh - 230px)*var(--aspect));margin-inline:auto;aspect-ratio:var(--aspect)}
.stage video{position:absolute;inset:0;width:100%;height:100%;display:block}
.transport{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:14px 0 8px}
.transport .now{flex:1 1 260px}
.strip{display:flex;gap:3px;height:46px;padding-bottom:4px}
.strip button{flex:var(--d) 1 0;min-width:28px;padding:0 0 0 8px;border-radius:3px;text-align:left;font:600 13px/1 var(--mono);color:var(--muted);background:var(--field);overflow:hidden;white-space:nowrap}
.strip button.on{color:var(--ink);box-shadow:inset 0 -3px 0 var(--accent)}
.strip button[data-s=approved]{background:var(--accent);color:var(--on-accent)}
.strip button[data-s=change]{background:var(--bg);box-shadow:inset 0 0 0 2px var(--accent);color:var(--ink)}
#scenes{padding-top:clamp(48px,7vw,96px)}
.scene{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:20px clamp(24px,4vw,56px);padding:34px 0 42px;border-top:1px solid var(--line)}
.scene .clips{display:grid;gap:12px;align-content:start}
.scene video{width:100%;display:block;background:#000;aspect-ratio:var(--aspect)}
.pair{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}
figure{margin:0;display:grid;gap:8px}
figcaption{font-size:15px;color:var(--muted)}
figcaption b{color:var(--ink);font-weight:600}
.scene .text{display:grid;gap:14px;align-content:start}
.scene .when{display:flex;gap:14px;color:var(--muted)}
.say{font:700 clamp(19px,2vw,23px)/1.3 var(--display);letter-spacing:-.01em}
.say em{font-style:normal;color:var(--accent)}
dl{margin:0;display:grid;gap:10px}
dl div{display:grid;grid-template-columns:6.6em minmax(0,1fr);gap:12px}
dt{color:var(--muted);font-size:15px}
dd{margin:0}
.ask{display:flex;flex-wrap:wrap;gap:8px}
textarea{width:100%;min-height:84px;resize:vertical;background:var(--field);border:1px solid var(--line);border-radius:6px;padding:12px 14px;font-size:16px;line-height:1.45}
textarea::placeholder{color:var(--muted)}
#notes{margin-top:clamp(40px,6vw,80px);padding:clamp(40px,6vw,72px) 0;background:var(--accent);color:var(--on-accent)}
#notes .w{display:grid;gap:18px}
#notes h2{font-size:clamp(30px,4.4vw,52px)}
#notes pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:400 15px/1.55 var(--mono);max-width:78ch}
#notes button{background:var(--on-accent);color:var(--accent)}
#notes button.alt{background:none;color:var(--on-accent);box-shadow:inset 0 0 0 2px var(--on-accent)}
#notes button:focus-visible{outline-color:var(--on-accent)}
#done{min-height:1.5em}
@media(max-width:780px){
 body{font-size:16px}
 header{padding:26px 0 18px}
 .stage{width:100%}
 .scene{grid-template-columns:minmax(0,1fr);padding:26px 0 32px}
 .scene .clips>video{width:calc(100% + 40px);margin-inline:-20px}
 .pair{grid-template-columns:minmax(0,1fr)}
 .strip button{font-size:12px;padding-left:5px}
 dl div{grid-template-columns:minmax(0,1fr);gap:2px}
}
</style>
</head>
<body>
<header class="w">
<p class="dim" id="kicker"></p>
<h1 id="title"></h1>
<p id="claim"></p>
<div class="meta dim"><span id="facts" class="num"></span><span id="count"></span></div>
</header>
<div class="stage" id="stage"><video id="player" playsinline preload="metadata"></video></div>
<div class="w">
<div class="transport"><button class="go" id="play" type="button">Play the film</button><p class="now"><span id="nowname"></span> <span class="dim num" id="nowtime"></span></p></div>
<div class="strip" id="strip" role="group" aria-label="Scenes in order"></div>
</div>
<main class="w" id="scenes"></main>
<section id="notes" aria-labelledby="notes-h">
<div class="w">
<h2 id="notes-h">Send your notes</h2>
<p>Paste them to your agent, or save the file into this folder. Nothing on this page leaves your computer until you do.</p>
<pre id="out"></pre>
<div class="ask"><button type="button" id="copy">Copy notes</button><button type="button" class="alt" id="save">Save notes.md</button></div>
<p id="done" aria-live="polite"></p>
</div>
</section>
<script type="application/json" id="data">${data}</script>
<script>
(() => {
const m = JSON.parse(document.getElementById('data').textContent);
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, kids = []) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids) n.append(k); return n; };
const time = (s) => { const mm = Math.floor(s / 60); return mm + ':' + (s - mm * 60).toFixed(1).padStart(4, '0'); };
const store = (() => { try { const k = '__mc'; localStorage.setItem(k, k); localStorage.removeItem(k); return localStorage; } catch { const mem = new Map(); return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }; } })();
const key = (s, v) => 'matchcut-storyboard:' + m.title + ':' + s.id + ':v' + v.n;
const read = (s, v) => { try { return JSON.parse(store.getItem(key(s, v)) || '{}'); } catch { return {}; } };
const write = (s, v, value) => store.setItem(key(s, v), JSON.stringify(value));
const latest = (s) => s.versions[s.versions.length - 1];
document.documentElement.style.setProperty('--aspect', String(m.aspect || 16 / 9));
$('kicker').textContent = 'Storyboard. The clips are drafts at ' + Math.round(m.draft.scale * 100) + '% size and ' + Math.round(m.draft.fps) + ' frames a second' + (m.hasSound ? ', with sound.' : ', without sound.') + ' The full film is made after you approve.';
$('title').textContent = m.title;
$('claim').textContent = m.claim;
$('facts').textContent = time(m.length) + ' long, ' + m.scenes.length + ' scenes';
const strip = $('strip');
const segs = m.scenes.map((s, i) => { const b = el('button', { type: 'button', textContent: String(i + 1).padStart(2, '0'), title: s.name }); b.style.setProperty('--d', String(s.duration)); b.setAttribute('aria-label', 'Play scene ' + (i + 1) + ', ' + s.name); b.addEventListener('click', () => go(i, true)); strip.append(b); return b; });
const status = () => {
  let ok = 0;
  m.scenes.forEach((s, i) => { const st = read(s, latest(s)).status || ''; if (st === 'approved') ok += 1; segs[i].dataset.s = st; });
  $('count').textContent = ok + ' of ' + m.scenes.length + ' approved';
  $('out').textContent = notes();
};
const notes = () => {
  const lines = ['Storyboard notes for ' + m.title, ''];
  const change = [];
  let ok = 0;
  m.scenes.forEach((s, i) => {
    const v = latest(s); const r = read(s, v); const st = r.status || '';
    if (st === 'approved') ok += 1; if (st === 'change') change.push(s.id);
    lines.push((i + 1) + '. ' + s.name + ' [' + s.id + ', version ' + v.n + ', ' + time(s.start) + ' to ' + time(s.start + s.duration) + ']: ' + (st === 'approved' ? 'approved' : st === 'change' ? 'change it' : 'no answer yet'));
    if ((r.note || '').trim()) lines.push('   ' + r.note.trim().replace(/\\n+/g, '\\n   '));
  });
  lines.push('', ok + ' of ' + m.scenes.length + ' approved.');
  if (change.length) lines.push('Redo these, then show the storyboard again: ' + (m.command ? m.command + ' --only ' + change.join(',') : change.join(', ')));
  if (ok === m.scenes.length) lines.push('Every scene is approved: render the full film.');
  else lines.push('Do not render the full film until every scene is approved.');
  return lines.join('\\n');
};
const player = $('player');
let at = -1; let film = false;
const go = (i, play) => {
  at = i; const s = m.scenes[i]; const v = latest(s);
  player.src = v.clip; player.poster = v.poster;
  segs.forEach((b, k) => b.classList.toggle('on', k === i));
  $('nowname').textContent = (i + 1) + '. ' + s.name;
  $('nowtime').textContent = time(s.start) + ' to ' + time(s.start + s.duration);
  if (play) player.play().catch(() => {});
};
player.addEventListener('ended', () => { if (film && at + 1 < m.scenes.length) go(at + 1, true); else { film = false; $('play').textContent = 'Play the film'; } });
$('play').addEventListener('click', () => {
  if (film && !player.paused) { player.pause(); film = false; $('play').textContent = 'Play the film'; return; }
  film = true; $('play').textContent = 'Pause'; go(at < 0 || at >= m.scenes.length - 1 || player.ended ? 0 : at, true);
});
player.controls = true;
const main = $('scenes');
m.scenes.forEach((s, i) => {
  const v = latest(s); const prev = s.versions[s.versions.length - 2];
  const clip = el('video', { src: v.clip, poster: v.poster, controls: true, preload: 'none', playsInline: true });
  clip.setAttribute('aria-label', 'Scene ' + (i + 1) + ', version ' + v.n);
  const clips = el('div', { className: 'clips' });
  if (prev) {
    const old = el('video', { src: prev.clip, poster: prev.poster, controls: true, preload: 'none', playsInline: true });
    old.setAttribute('aria-label', 'Scene ' + (i + 1) + ', the version before');
    const was = read(s, prev);
    clips.classList.add('pair');
    clips.append(
      el('figure', {}, [clip, el('figcaption', {}, [el('b', { textContent: 'Now' }), ' version ' + v.n])]),
      el('figure', {}, [old, el('figcaption', {}, [el('b', { textContent: 'Before' }), ' version ' + prev.n + (was.note ? '. Your note: ' + was.note : '')])]),
    );
  } else clips.append(clip);
  const dl = el('dl');
  for (const [k, val] of [['What it shows', s.shows], ['Sound', s.sound], ['Why it is here', s.why], ['The facts', s.source]]) if (val) dl.append(el('div', {}, [el('dt', { textContent: k }), el('dd', { textContent: val })]));
  const r = read(s, v);
  const yes = el('button', { type: 'button', textContent: 'Approve' });
  const no = el('button', { type: 'button', textContent: 'Ask for a change' });
  const box = el('textarea', { value: r.note || '', placeholder: 'What should change, or what you like' });
  box.setAttribute('aria-label', 'Note on scene ' + (i + 1));
  const sync = () => { const cur = read(s, v); yes.setAttribute('aria-pressed', String(cur.status === 'approved')); no.setAttribute('aria-pressed', String(cur.status === 'change')); status(); };
  const set = (st) => { const cur = read(s, v); write(s, v, { ...cur, status: cur.status === st ? '' : st }); sync(); };
  yes.addEventListener('click', () => set('approved'));
  no.addEventListener('click', () => { set('change'); if (read(s, v).status === 'change') box.focus(); });
  box.addEventListener('input', () => { const cur = read(s, v); write(s, v, { ...cur, note: box.value, status: cur.status || (box.value.trim() ? 'change' : '') }); sync(); });
  const text = el('div', { className: 'text' }, [
    el('p', { className: 'when num' }, [el('span', { textContent: String(i + 1).padStart(2, '0') }), el('span', { textContent: time(s.start) + ' to ' + time(s.start + s.duration) }), el('span', { textContent: 'version ' + v.n })]),
    el('h2', { textContent: s.name }),
  ]);
  if (s.copy) {
    const say = el('p', { className: 'say' });
    s.copy.split(/([*][^*]+[*])/).filter(Boolean).forEach((part) => say.append(/^[*][^*]+[*]$/.test(part) ? el('em', { textContent: part.slice(1, -1) }) : part));
    text.append(say);
  }
  text.append(dl, el('div', { className: 'ask' }, [yes, no]), box);
  main.append(el('section', { className: 'scene', id: 'scene-' + s.id }, [clips, text]));
  sync();
});
go(0, false);
const flash = (msg) => { $('done').textContent = msg; };
$('copy').addEventListener('click', async () => {
  const t = notes();
  try { await navigator.clipboard.writeText(t); flash('Copied. Paste it to your agent.'); return; } catch {}
  const area = el('textarea', { value: t }); document.body.append(area); area.select();
  const ok = document.execCommand && document.execCommand('copy'); area.remove();
  flash(ok ? 'Copied. Paste it to your agent.' : 'Your browser would not copy it. Select the notes above and copy them.');
});
$('save').addEventListener('click', () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([notes() + '\\n'], { type: 'text/markdown' })), download: 'notes.md' });
  document.body.append(a); a.click(); a.remove();
  flash('Saved as notes.md. Move it into this storyboard folder, or give it to your agent.');
});
status();
})();
</script>
</body>
</html>
`;
};
