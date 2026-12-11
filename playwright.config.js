import { chromium, defineConfig } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

// Tests never default to 4173: that is where a hand-started dev server usually runs. Default 4199:
// Playwright starts (or reuses) scripts/serve.mjs there. LMF_PORT picks another port.
const PORT = Number(process.env.LMF_PORT ?? 4199);
const BASE = `http://127.0.0.1:${PORT}`;

// Normally: npx playwright install chromium. If the browser matching the installed Playwright is
// missing (macOS), use the newest headless shell that is already there. LMF_CHROME names another one.
function browserPath() {
  if (process.env.LMF_CHROME) return process.env.LMF_CHROME;
  if (process.platform !== "darwin" || existsSync(chromium.executablePath())) return undefined;
  const cache = path.join(homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(cache)) return undefined;
  const revision = (name) => Number(name.split("-")[1]);
  return readdirSync(cache)
    .filter((name) => /^chromium_headless_shell-\d+$/.test(name))
    .sort((a, b) => revision(b) - revision(a))
    .map((name) => path.join(cache, name, `chrome-headless-shell-mac-${process.arch}`, "chrome-headless-shell"))
    .find((file) => existsSync(file));
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: BASE,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    launchOptions: { executablePath: browserPath() },
  },
  webServer: {
    command: "node scripts/serve.mjs",
    env: { PORT: String(PORT) },
    url: BASE,
    reuseExistingServer: !process.env.CI,
  },
});
