#!/usr/bin/env node
// Erzeugt zu jedem assets/img/projects/*.webp eine <name>-640.webp (braucht cwebp).
// Idempotent: vorhandene, aktuelle Varianten bleiben. --force erzeugt alle neu.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT, imageSize } from '../src/lib.mjs';

const WIDTH = 640;
const dir = path.join(ROOT, 'assets/img/projects');
const force = process.argv.includes('--force');

let made = 0;
let kept = 0;
let failed = 0;
for (const name of readdirSync(dir).filter((f) => f.endsWith('.webp') && !f.endsWith(`-${WIDTH}.webp`) && !f.startsWith('.'))) {
  const source = path.join(dir, name);
  const target = path.join(dir, name.replace(/\.webp$/, `-${WIDTH}.webp`));
  if (!force && existsSync(target) && statSync(target).mtimeMs >= statSync(source).mtimeMs) {
    kept++;
    continue;
  }
  const size = imageSize(source);
  if (!size) {
    console.warn(`WARNUNG: ${name}: Maße nicht lesbar, übersprungen`);
    failed++;
    continue;
  }
  const resize = size.width > WIDTH ? ['-resize', String(WIDTH), '0'] : [];
  const temp = `${target}.tmp`;
  try {
    execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-sharp_yuv', ...resize, source, '-o', temp], { stdio: ['ignore', 'ignore', 'inherit'] });
    renameSync(temp, target);
    made++;
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.error('FEHLER: cwebp nicht gefunden (brew install webp)');
      process.exit(1);
    }
    console.warn(`WARNUNG: ${name}: ${error.message}`);
    failed++;
  }
}
console.log(`thumbs: ${made} erzeugt, ${kept} aktuell, ${failed} Fehler`);
process.exit(failed ? 1 : 0);
