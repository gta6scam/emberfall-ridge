// main.ts — EMBERFALL RIDGE entrypoint (copy-pattern).
// Copies the finished game + screenshots next to this file into
// MAKEFUN_OUTPUT_DIR, then asks the kit's buildDossier to validate the
// bundle and write the dossier. This file never renders the game itself.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function main(): Promise<void> {
  await mkdir(OUT, { recursive: true });
  // Start clean so stale files from an earlier run can never leak in.
  await rm(join(OUT, 'game'), { recursive: true, force: true });
  await rm(join(OUT, 'screenshots'), { recursive: true, force: true });
  await rm(join(OUT, 'dossier.json'), { force: true });

  await cp(join(HERE, 'game'), join(OUT, 'game'), { recursive: true });
  await cp(join(HERE, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });

  const dossier = buildDossier(OUT, CAPS);
  await writeFile(join(OUT, 'dossier.json'), dossier, 'utf8');
  console.log('dossier written to ' + join(OUT, 'dossier.json'));
}

try {
  await main();
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(msg);
  process.exit(1);
}
