// NEON VOID — hand-in program. Copies the playable game and its
// screenshots into the output directory, then writes the dossier the
// judges read, using the kit's own dossier builder so the bytes match
// what the gate rebuilds. Run: MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const TEXT_CAP_BYTES = 163_840;
const SCREENSHOT_LIMIT = { max: 4, max_bytes: 256 * 1024 };
const GAME_FILE_LIMIT = 993;
const GAME_BYTE_LIMIT = 48 * 1024 * 1024;
const GAME_PATH_LIMIT = 1000;

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  for (const name of readdirSync(sourceDir)) {
    const source = join(sourceDir, name);
    const target = join(targetDir, name);
    if (statSync(source).isDirectory()) copyTree(source, target);
    else copyFileSync(source, target);
  }
}

function handIn(): void {
  copyTree(join(repoDir, 'game'), join(outputDir, 'game'));
  copyTree(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'));
  const dossier = buildDossier(outputDir, {
    text_max_bytes: TEXT_CAP_BYTES,
    screenshots: SCREENSHOT_LIMIT,
    game_max_files: GAME_FILE_LIMIT,
    game_max_bytes: GAME_BYTE_LIMIT,
    game_path_max_bytes: GAME_PATH_LIMIT
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

try {
  handIn();
} catch (error) {
  if (error instanceof DossierError) {
    console.error('dossier refused: ' + error.message);
    process.exit(1);
  }
  throw error;
}
