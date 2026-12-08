// Ember Coast Cup — entry program (Node 22, TypeScript as-is).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// It never modifies the output directory itself: no chmod, no removal of
// /output, only the files it owns are written (default modes: 0644 / 0755).
// Paths resolve from this program's own location, never from the cwd.
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src).sort();
  for (const name of entries) {
    const from = join(src, name);
    const to = join(dest, name);
    const st = statSync(from);
    if (st.isDirectory()) copyTree(from, to);
    else if (st.isFile()) copyFileSync(from, to);
  }
}

function requireDir(path: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`missing directory in this repo: ${path}`);
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  requireDir(gameDir);
  requireDir(shotsDir);
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error(`missing entrypoint: ${join(gameDir, 'index.html')}`);
  }
  copyTree(gameDir, join(OUT_DIR, 'game'));
  copyTree(shotsDir, join(OUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUT_DIR, CAPS);
  writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
}

main();
