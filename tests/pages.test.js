import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const manifest = JSON.parse(await readFile(new URL("../manifest.webmanifest", import.meta.url), "utf8"));

test("keeps game assets relative so GitHub Pages can host the app under /tictaccombat/", () => {
  assert.match(html, /href="styles\.css\?v=fighter-setup-1"/);
  assert.match(html, /src="game\.js"/);
  assert.match(html, /src="docs\/assets\/jumble-icon\.png"/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/);
  assert.match(html, /manifest\.webmanifest/);
});

test("exposes iOS home-screen web app metadata and icons", () => {
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /apple-mobile-web-app-status-bar-style/);
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /viewport-fit=cover/);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "180x180"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512"));
});

test("builds a GitHub Pages artifact with the game, icons, and jumble asset", async () => {
  const result = spawnSync(process.execPath, ["scripts/build-pages.mjs"], {
    cwd: new URL("..", import.meta.url),
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);

  for (const relativePath of [
    "dist/index.html",
    "dist/styles.css",
    "dist/game.js",
    "dist/game-logic.js",
    "dist/theme-sounds.js",
    "dist/manifest.webmanifest",
    "dist/.nojekyll",
    "dist/docs/assets/jumble-icon.png",
    "dist/icons/apple-touch-icon.png",
    "dist/icons/icon-192.png",
    "dist/icons/icon-512.png",
    "dist/apple-touch-icon.png",
    "dist/favicon.ico",
  ]) {
    await access(new URL(`../${relativePath}`, import.meta.url));
  }
});
