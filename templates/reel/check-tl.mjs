import fs from 'node:fs';

const tl = JSON.parse(fs.readFileSync(new URL('./src/tl.json', import.meta.url), 'utf8'));
const problems = [];
const PAN = 300;
const ZOOM = 1.6;
const SLOW = 0.6;
const LANDS = 0.3;
const HOLD = 0.8;
const PER_WORD = 0.18;

const shotsById = new Map();
tl.shots.forEach((s, i) => {
  shotsById.set(s.id, s);
  const next = tl.shots[i + 1];
  if (next && next.from < s.to - 1e-6) {
    problems.push(`${s.id}: ends at ${s.to} s but ${next.id} starts at ${next.from} s`);
  }
  if (s.to <= s.from) {
    problems.push(`${s.id}: ends before it starts`);
  }
  if (i === 0 || !s.cam?.length) return;
  const [a, b] = s.cam;
  if (b && b.T - s.from <= 1.5) {
    const pan = Math.hypot(b.fx - a.fx, b.fy - a.fy);
    const zoom = Math.max(b.s / a.s, a.s / b.s);
    const dur = b.T - a.T;
    if ((pan > PAN || zoom > ZOOM) && dur > SLOW) {
      problems.push(
        `${s.id}: cut, then travel - camera moves ${Math.round(pan)} px and ${zoom.toFixed(2)}x over ${dur.toFixed(2)} s right after the cut at ${s.from} s; open framed on the subject`
      );
    }
  }
});

const lastShot = tl.shots[tl.shots.length - 1];
if (tl.end && tl.end.from < lastShot.to - 1e-6) {
  problems.push(`end card at ${tl.end.from} s starts before ${lastShot.id} ends (${lastShot.to} s)`);
}

for (const l of tl.lines ?? []) {
  if (l.from < 0 || l.to > tl.total || l.to <= l.from) {
    problems.push(`caption "${l.text}" has bad times`);
    continue;
  }
  const words = l.text.trim().split(/\s+/).length;
  const need = LANDS + Math.max(HOLD, PER_WORD * words);
  if (l.to - l.from < need - 1e-6) {
    problems.push(
      `caption "${l.text}": on screen ${(l.to - l.from).toFixed(2)} s, needs ${need.toFixed(2)} s to read (${words} words); hold longer or cut words`
    );
  }
}

if (!tl.cover || !String(tl.cover.title ?? '').trim()) {
  problems.push('cover: every film needs a cover block with a title for the 1920x1080 Cover composition');
} else if (typeof tl.cover.hold === 'number' && (tl.cover.hold < 0 || tl.cover.hold > 1.0)) {
  problems.push(`cover.hold: ${tl.cover.hold} s; keep Frame-0 cover hold between 0 and 1.0 s`);
}

for (const sp of tl.spotlights ?? []) {
  const shot = shotsById.get(sp.shotId);
  if (!shot) {
    problems.push(`spotlight "${sp.label}": references unknown shotId "${sp.shotId}"`);
  } else if (sp.from < shot.from - 1e-6 || sp.to > shot.to + 1e-6 || sp.to <= sp.from) {
    problems.push(`spotlight "${sp.label}": times [${sp.from}, ${sp.to}] fall outside shot "${sp.shotId}" [${shot.from}, ${shot.to}]`);
  }
}

for (const k of tl.kinetics ?? []) {
  const dur = k.to - k.from;
  if (k.from < 0 || k.to > tl.total || dur <= 0) {
    problems.push(`kinetic card at ${k.from} s has invalid range`);
  } else if (dur < 0.5 || dur > 2.4) {
    problems.push(`kinetic card at ${k.from} s runs ${dur.toFixed(2)} s; keep punch-cards between 0.5 and 2.4 s`);
  }
}

const heroes = tl.heroes ?? [tl.opening?.length ? tl.shots[0].from : null, tl.moment, tl.end?.from].filter((t) => t != null);
if (heroes.length > 5) {
  problems.push(`heroes: ${heroes.length} moments; pick the 3 to 5 that matter, the rest of the cuts are free`);
}
for (const h of heroes) {
  if (!(h >= 0 && h <= tl.total)) {
    problems.push(`hero at ${h} s is outside the film (0 to ${tl.total} s)`);
  }
}

if (problems.length) {
  console.error(problems.map((p) => '  ' + p).join('\n'));
  process.exit(1);
}
console.log(
  `tl.json ok: ${tl.shots.length} shots, cover ready, no cut lands on travel, every caption reads, heroes at ${heroes.map((h) => h + ' s').join(', ') || 'none'}`
);
