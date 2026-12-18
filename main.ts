// Moonpetal — Duel of Paper Lanterns: submission entrypoint.
//
// The playable game lives in game/ as plain static files (index.html plus ES
// modules, no build step, no network). This program is the hand-in step: it
// stages game/ and screenshots/ into the output directory and asks the
// vendored make.fun library to summarise them into dossier.json, which is
// what the judge reads. Screenshots are ordered by filename; 1-cover.jpg is
// the cover shot of a duel in progress.
//
// Local dry run (MAKEFUN_OUTPUT_DIR stands in for /output):
//   MAKEFUN_OUTPUT_DIR=/tmp/card-out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve paths relative to this file, not the caller's working directory,
// so the grader can invoke it from anywhere.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Stage the game itself.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

// Stage the screenshots, if the folder is present.
const shotsOut = join(outputDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
const shotsIn = join(repoRoot, 'screenshots');
if (existsSync(shotsIn)) {
  cpSync(shotsIn, shotsOut, { recursive: true });
}

// The scorer's caps for this competition: up to 4 screenshots of at most
// 256 KiB each, a game tree of at most 993 entries / 48 MiB with no path
// longer than 1000 bytes, and 160 KiB of dossier text. Passing them here
// means an entry the scorer would refuse fails loudly on a local run
// instead of silently at grading time.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, scorerCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // A cap refusal: say what was refused and fail the run, so no stale or
  // partial dossier.json is handed in.
  console.error(`main.ts: dossier refused, nothing written: ${err.message}`);
  process.exitCode = 1;
}
