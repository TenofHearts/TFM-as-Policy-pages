import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1. Verify all relative src/href references in index.html exist
const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)]
  .map((m) => m[1])
  .filter((s) => !/^(?:https?:|mailto:)/.test(s));

for (const ref of refs) {
  if (ref.startsWith('/')) throw new Error('Absolute root path breaks GitHub Pages subpaths: ' + ref);
  if (!fs.existsSync(path.join(root, ref))) throw new Error('Missing resource: ' + ref);
}

// 2. Verify structured datasets
const atari = JSON.parse(fs.readFileSync(path.join(root, 'assets/atari.json'), 'utf8'));
if (atari.length !== 56) throw new Error(`Expected 56 Atari rows, got ${atari.length}`);

const atariCsvLines = fs.readFileSync(path.join(root, 'assets/atari.csv'), 'utf8').trim().split(/\r?\n/);
if (atariCsvLines.length !== 57) throw new Error(`Expected 57 Atari CSV lines, got ${atariCsvLines.length}`);

const mwCsvLines = fs.readFileSync(path.join(root, 'assets/metaworld.csv'), 'utf8').trim().split(/\r?\n/);
if (mwCsvLines.length !== 49) throw new Error(`Expected 49 Meta-World CSV lines (header + 23 + 25), got ${mwCsvLines.length}`);

const collabCsvLines = fs.readFileSync(path.join(root, 'assets/collaboration.csv'), 'utf8').trim().split(/\r?\n/);
if (collabCsvLines.length !== 16) throw new Error(`Expected 16 Collaboration CSV lines (header + 15), got ${collabCsvLines.length}`);

// 3. Verify demo manifest and all video/poster resources
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'demos/manifest.json'), 'utf8'));
let totalDemos = 0;
for (const domain of manifest.domains) {
  if (!domain.demos.length || !domain.demos[domain.initial]) {
    throw new Error('Invalid demo domain: ' + domain.id);
  }
  for (const demo of domain.demos) {
    for (const ref of [demo.src, demo.poster].filter(Boolean)) {
      if (ref.startsWith('/')) throw new Error('Absolute demo path: ' + ref);
      if (!fs.existsSync(path.join(root, ref))) throw new Error('Missing demo resource: ' + ref);
    }
    totalDemos += 1;
  }
  console.log(`  ${domain.title}: ${domain.demos.length} demo videos verified (initial: ${domain.demos[domain.initial].title}).`);
}

// 4. Verify GitHub Pages readiness (.nojekyll + file size limits)
if (!fs.existsSync(path.join(root, '.nojekyll'))) throw new Error('Missing .nojekyll');

let totalBytes = 0;
let maxFile = { path: '', bytes: 0 };
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.git') continue;
      walk(full);
    } else {
      const size = fs.statSync(full).size;
      totalBytes += size;
      if (size > maxFile.bytes) maxFile = { path: path.relative(root, full), bytes: size };
      if (size > 50 * 1024 * 1024) throw new Error(`File exceeds 50 MB GitHub warning threshold: ${full}`);
    }
  }
}
walk(root);

console.log(
  `Validated ${refs.length} HTML links, 56 Atari rows, 48 Meta-World rows, 15 collaboration rows, and ${totalDemos} demos.`
);
console.log(
  `Total site size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB | Largest file: ${maxFile.path} (${(maxFile.bytes / 1024 / 1024).toFixed(2)} MB).`
);
