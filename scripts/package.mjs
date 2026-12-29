// Release-ZIP packen: node scripts/package.mjs (vorher 2D und 3D bauen)
// Ergebnis: release-out/itsapixelworld-<Version>.zip und release-out/notes.md
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname, R = (f) => root + f, stop = (t) => { console.error('ABBRUCH: ' + t); process.exit(1); };
const { version } = JSON.parse(readFileSync(R('package.json'), 'utf8')), out = R('release-out/'), dir = out + 'itsapixelworld/';
if (!/^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/.test(version)) stop(`Version „${version}“ in package.json ist keine gültige Versionsnummer.`);

const notes = R(`docs/releases/${version}.md`);
if (!existsSync(notes) || readFileSync(notes, 'utf8').trim().length < 40) stop(`Der Release-Text docs/releases/${version}.md fehlt oder ist leer.`);
for (const f of ['dist/index.html', 'dist/version-2d.json', '3d/dist/pixelhaus3d.html', '3d/dist/version-3d.json']) if (!existsSync(R(f))) stop(`${f} fehlt. Zuerst 2D und 3D bauen.`);

// Die Lizenztexte müssen zu den eingebauten Fassungen passen
const legal = readFileSync(R('scripts/release/THIRD-PARTY-NOTICES.txt'), 'utf8');
for (const [, name, v] of legal.matchAll(/^===== (\S+) (\d[\w.-]*) \(/gm)) {
  const f = R(`node_modules/${name}/package.json`), now = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).version : 'nicht installiert';
  if (now !== v) stop(`THIRD-PARTY-NOTICES.txt nennt ${name} ${v}, eingebaut ist: ${now}. Bitte die Lizenztexte aktualisieren.`);
}

rmSync(out, { recursive: true, force: true }); mkdirSync(out);
cpSync(R('dist'), dir, { recursive: true });
for (const f of ['pixelhaus3d.html', 'version-3d.json']) copyFileSync(R('3d/dist/' + f), dir + f);
copyFileSync(R('LICENSE'), dir + 'LICENSE'); writeFileSync(dir + 'THIRD-PARTY-NOTICES.txt', legal);
writeFileSync(dir + 'INSTALL.txt', readFileSync(R('scripts/release/INSTALL.txt'), 'utf8').replaceAll('{version}', version));

const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => statSync(dir + f).isFile()), bad = files.filter((f) => /(^|\/)(haus|house)[^/]*\.json$|mein-haus\.css$|\.gml$|\.env|setup.*\.json$/i.test(f));
if (bad.length) stop('Private Dateien gehören nicht ins Paket: ' + bad.join(', '));
if (files.filter((f) => /^lang\/.*\.json$/.test(f)).length < 15) stop('Im Ordner lang/ fehlen Sprachdateien.');

copyFileSync(notes, out + 'notes.md');
const zip = `itsapixelworld-${version}.zip`; execFileSync('python3', ['-m', 'zipfile', '-c', zip, 'itsapixelworld'], { cwd: out });
console.log(`${zip}: ${Math.round(statSync(out + zip).size / 1024)} KB, ${files.length} Dateien`);
