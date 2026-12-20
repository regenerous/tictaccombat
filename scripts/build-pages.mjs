import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");

const FILES = [
  "index.html",
  "styles.css",
  "game.js",
  "game-logic.js",
  "theme-sounds.js",
  "manifest.webmanifest",
  ".nojekyll",
];

async function copyFile(relativePath) {
  const destination = join(DIST, relativePath);
  await mkdir(dirname(destination), { recursive: true });
  await cp(join(ROOT, relativePath), destination);
}

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });

for (const file of FILES) {
  await copyFile(file);
}

await cp(join(ROOT, "icons"), join(DIST, "icons"), { recursive: true });
await copyFile("docs/assets/jumble-icon.png");
await cp(join(ROOT, "icons", "apple-touch-icon.png"), join(DIST, "apple-touch-icon.png"));
await cp(join(ROOT, "icons", "favicon.ico"), join(DIST, "favicon.ico"));

console.log(`GitHub Pages site written to ${DIST}`);
