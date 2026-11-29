// TUMBLEYARD — hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library, no
// network request). This program copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.

import { createHash } from 'node:crypto';
import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The directory this file lives in: the repository root, beside game/. */
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

/** Where the entry is handed in: /output in the grader, or the env override. */
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
 * bytes; the others refuse an entry the scorer would refuse (more than 4
 * screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
 * game files, in all, or a path under game/ over 1000 bytes: game/ counts
 * beside /output's own 1000-entry cap, its screenshots/ and dossier.json). */
function gateCaps(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

/** Copy one directory of the entry into the output, creating it first.
 * A missing screenshots/ is not an error here: buildDossier refuses it
 * itself, with the reason, rather than this program crashing on a copy. */
function copyEntryDir(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

/** Stage the whole entry in the output directory: the game, then its shots. */
function stageEntry(): void {
  mkdirSync(outputDir, { recursive: true });
  copyEntryDir('game');
  copyEntryDir('screenshots');
}

/** Build the dossier from what was staged and write it to the output. */
function writeDossier(): void {
  const caps = gateCaps();
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

/** Read the dossier back and report its size and sha256, so a local run can
 * be compared with another run byte for byte without opening the file. */
function verifyOutput(): void {
  const bytes = readFileSync(join(outputDir, 'dossier.json'));
  const sha = createHash('sha256').update(bytes).digest('hex');
  console.log(`dossier.json: ${bytes.length} bytes, sha256 ${sha}`);
}

stageEntry();
try {
  writeDossier();
  verifyOutput();
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from you,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(outputDir, gateCaps(), err));
  process.exitCode = 1;
}

// ---- dossier refusals: every refusal buildDossier would make, listed ----

/** Read a directory's entries; on failure record why and return none. */
function readEntries(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Walk a tree under `dir`, collecting refusals about its shape and caps. */
function walkTree(dir: string, root: string, caps: DossierCaps, found: string[]): void {
  const top = join(dir, root);
  if (!isDir(top)) {
    found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
    return;
  }
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? 1000;
  const files: { path: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const long: string[] = [];
  const perTop = new Map<string, number>();
  let entries = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const at = rel === '' ? top : join(top, rel);
    for (const e of readEntries(at, rel === '' ? `${root}/` : `${root}/${rel}/`, found)) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > maxPath) {
        long.push(`dossier cap: ${root}/${path} is a path of ${Buffer.byteLength(path)} bytes (max ${maxPath})`);
      }
      entries++;
      const st = lstatSync(join(top, path));
      if (st.isDirectory()) {
        dirs.push(path);
        stack.push(path);
      } else if (st.isFile()) {
        files.push({ path, bytes: st.size });
      } else {
        found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
      }
      if (rel !== '') perTop.set(path.split('/')[0]!, (perTop.get(path.split('/')[0]!) ?? 0) + 1);
    }
  }
  found.push(...long.slice(0, 5));
  if (long.length > 5) found.push(`dossier cap: ... and ${long.length - 5} more paths under ${root}/ over ${maxPath} bytes`);
  if (entries > maxEntries) {
    const most = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([t, n]) => `${root}/${t}/ (${n})`);
    found.push(`dossier cap: ${root}/ has ${entries} files and directories (max ${maxEntries})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > maxBytes) {
    const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3)
      .map((f) => `${root}/${f.path} (${f.bytes} bytes)`);
    found.push(`dossier cap: ${root}/'s files come to ${total} bytes (max ${maxBytes}); the largest: ${largest.join(', ')}`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (dirs.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
  else if (index === undefined) found.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
  else if (index.bytes > 1048576) found.push(`dossier cap: ${root}/index.html is ${index.bytes} bytes (max 1048576)`);
}

/** Check screenshots/ against its count, size and format caps. */
function checkShots(dir: string, caps: DossierCaps, found: string[]): void {
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? 8, 8);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? 4194304, 4194304);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const shots = readEntries(shotsDir, 'screenshots/', found)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots}): ${shots.join(', ')}`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    if (lstatSync(path).size > maxShotBytes) {
      found.push(`dossier cap: screenshots/${name} is ${lstatSync(path).size} bytes (max ${maxShotBytes})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

/** Every refusal buildDossier would make of `dir` under `caps`, one line each. */
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  walkTree(dir, 'game', caps, found);
  checkShots(dir, caps, found);
  return found;
}

/** What main.ts prints on stderr when buildDossier refuses. */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

/** Whether `path` is a directory (missing or unreadable counts as no). */
function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}
