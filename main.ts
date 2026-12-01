// HOWLPEAK — hand-in entrypoint (hand-authored for @yutulboy)
// Copy-pattern: the game is fully built and committed in game/ plus
// screenshots/; this entrypoint copies them into MAKEFUN_OUTPUT_DIR and
// writes the dossier the judge consumes. It never deletes the output
// directory itself — only the platform owns that directory.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore - vendor helper shipped inside the official kit repo
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// HOWLPEAK revision 1: resolve every path from this file's own location so
// the entrypoint works from any working directory the grader chooses.
const gameSrc = join(repoRoot, "game");
const shotsSrc = join(repoRoot, "screenshots");
const gameDst = join(outDir, "game");
const shotsDst = join(outDir, "screenshots");

mkdirSync(outDir, { recursive: true });
mkdirSync(gameDst, { recursive: true });
mkdirSync(shotsDst, { recursive: true });
cpSync(gameSrc, gameDst, { recursive: true });
cpSync(shotsSrc, shotsDst, { recursive: true });

const dossier = await buildDossier(repoRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
// HOWLPEAK revision 2: log the title line so grader logs identify this build.
console.log("HOWLPEAK dossier written to " + outDir + " — Survive 7 Summit Nights");
