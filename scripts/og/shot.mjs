// Fotografiert scripts/og/og.html als assets/img/og.jpg (1200×630).  node scripts/og/shot.mjs [Zieldatei]
import { existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(import.meta.dirname, '../..');
const out = path.resolve(process.argv[2] ?? path.join(ROOT, 'assets/img/og.jpg'));
const shell = path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell');

const browser = await chromium.launch(existsSync(shell) ? { executablePath: shell } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const missing = [];
// Dateien aus dem Repo unter einem Schein-Host ausliefern (file:// blockiert die Schrift).
await page.route('**/*', (route) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(route.request().url()).pathname));
  if (existsSync(file)) return route.fulfill({ path: file });
  missing.push(route.request().url());
  return route.fulfill({ status: 404, body: '' });
});
await page.goto('http://og.local/scripts/og/og.html', { waitUntil: 'networkidle' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map((img) => img.decode()));
});
if (missing.length) throw new Error(`Dateien fehlen: ${missing.join(', ')}`);
await page.screenshot({ path: out, type: 'jpeg', quality: 86 });
await browser.close();
console.log(`${path.relative(ROOT, out)}: ${Math.round((await stat(out)).size / 1024)} KB`);
