// Entry program for the Black Friday deal finder.
// Copies the site and screenshots into the output dir and writes dossier.json
// with the kit's buildDossier. Standard library only, no network, no deletes.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast with a clear message instead of a cryptic dossier error later.
if (!existsSync(join(repoRoot, 'app', 'index.html'))) {
  throw new Error('main.ts: app/index.html is missing from the repository');
}
const repoShots = join(repoRoot, 'screenshots');
if (!existsSync(repoShots) || readdirSync(repoShots).length === 0) {
  throw new Error('main.ts: screenshots/ holds no image: the first is the cover');
}

mkdirSync(out, { recursive: true });
cpSync(join(repoRoot, 'app'), join(out, 'app'), { recursive: true });

const shotsDir = join(out, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
cpSync(repoShots, shotsDir, { recursive: true });

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
