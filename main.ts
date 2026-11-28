// Baste & Bolt: Thanksgiving Escape — dossier builder (fresh, written for v4).
// Copies game/ and screenshots/ from this repo into the output directory
// and writes dossier.json via the vendored make.fun library.
// Output dir = MAKEFUN_OUTPUT_DIR || MAKEFUN_OUTPUT || "/output".
// Deterministic: two runs over the same repo write byte-identical dossier.json.
// Never removes the output directory itself (it may be a bind-mount):
// only its children are cleared.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || process.env.MAKEFUN_OUTPUT || '/output';
const repoDir = new URL('.', import.meta.url).pathname;

mkdirSync(outputDir, { recursive: true });

// Clear only the children of the output dir, never the dir itself.
for (const child of readdirSync(outputDir)) {
  rmSync(join(outputDir, child), { recursive: true, force: true });
}

const gameSrc = join(repoDir, 'game');
const shotsSrc = join(repoDir, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('game/ missing in repo');
if (!existsSync(shotsSrc)) throw new Error('screenshots/ missing in repo');

cpSync(gameSrc, join(outputDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('dossier written: ' + join(outputDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
