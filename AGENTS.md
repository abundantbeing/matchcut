# matchcut for agents

matchcut is a set of skills and a Node package for making launch, product and feature films in code, in any
brand's style. Everything runs with a shell and files, so any coding agent can use it.

## To make a film

1. Read `skills/matchcut/SKILL.md` first. It works out what the person wants, asks a few questions when the ask is
   thin, offers a storyboard, and sends you to the skill for each part.
2. Open the other skills only when a step names them: `skills/<name>/SKILL.md`, then its `references/` as needed.
3. matchcut is not on npm yet, so everything runs from this clone. Set it up once from this folder: `npm ci && npm run build`, then `node scripts/doctor.mjs` (Node 22 or newer,
   ffmpeg, the canvas renderer) says what is missing.
4. Start a film project with `npx matchcut new ../my-film`, run from this folder. The project points at this copy of
   matchcut, so `npm install` and `npx matchcut ...` work inside it. `npx matchcut --help` lists every command.

When your agent has a skills folder, `./install.sh` (or `./install.ps1` on Windows) links the skills there so they
load by themselves.

## To work on this repo

- `npm ci`, then in `packages/matchcut`: `npm run build`, `npx tsc -p . --noEmit` and `node --test test/*.test.mjs`.
- From the repo root: `node scripts/lint.mjs` for files and `node scripts/lint.mjs --commits <range>` for commit
  messages. Both must be clean.
- Brands in examples are invented. Fonts come from OFL packages on npm and are never committed.
