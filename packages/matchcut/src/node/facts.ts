import { spawnSync } from 'node:child_process';

export type ReleaseFacts = {
  range: string;
  commits: number;
  authors: string[];
  pullRequests: { number: number; title: string }[];
  first?: string;
  last?: string;
  source: string;
};

const PR = /\(#(\d+)\)\s*$|^Merge pull request #(\d+)/;

export const releaseFacts = (repo: string, range: string): ReleaseFacts => {
  const r = spawnSync('git', ['-C', repo, 'log', '--no-merges', '--format=%H%x1f%an%x1f%cI%x1f%s', range], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`matchcut facts: git log ${range} failed: ${(r.stderr || '').trim()}`);
  const merges = spawnSync('git', ['-C', repo, 'log', '--merges', '--format=%s%x1f%b%x1e', range], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const rows = r.stdout.split('\n').filter(Boolean).map((line) => line.split('\x1f'));
  const prs = new Map<number, string>();
  for (const [, , , subject] of rows) {
    const m = PR.exec(subject);
    if (m) prs.set(Number(m[1] ?? m[2]), subject.replace(/\s*\(#\d+\)\s*$/, ''));
  }
  for (const record of (merges.stdout || '').split('\x1e').map((x) => x.trim()).filter(Boolean)) {
    const [subject, body] = record.split('\x1f');
    const m = PR.exec(subject);
    if (m && !prs.has(Number(m[1] ?? m[2]))) prs.set(Number(m[1] ?? m[2]), (body || subject).trim().split('\n')[0]);
  }
  const dates = rows.map((row) => row[2]).sort();
  return {
    range,
    commits: rows.length,
    authors: [...new Set(rows.map((row) => row[1]))].sort((a, b) => a.localeCompare(b)),
    pullRequests: [...prs].map(([number, title]) => ({ number, title })).sort((a, b) => a.number - b.number),
    first: dates[0],
    last: dates.at(-1),
    source: `git log --no-merges ${range}`,
  };
};
