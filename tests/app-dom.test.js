import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

async function loadApp() {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const dom = new JSDOM(html, { url: "http://localhost:8080/", pretendToBeVisual: true });

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.Event = dom.window.Event;
  globalThis.HTMLElement = dom.window.HTMLElement;
  dom.window.HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };

  await import(`../game.js?dom-test=${Date.now()}-${Math.random()}`);
  return dom;
}

test("renders an interactive board and records a real UI win", async () => {
  const dom = await loadApp();
  const cells = [...document.querySelectorAll("[data-cell]")];
  assert.equal(cells.length, 16);

  [0, 4, 1, 5, 2, 6, 3].forEach((index) => cells[index].click());

  assert.match(document.querySelector("[data-status]").textContent, /Maya wins!/);
  assert.equal(document.querySelector('[data-player-score="0"]').textContent, "1");
  assert.equal(document.querySelector('[data-player-score="0"]').getAttribute("aria-label"), "1 win");
  assert.equal(document.querySelectorAll(".cell.is-winning").length, 4);
  assert.equal(document.querySelector("[data-win-connection]").hasAttribute("hidden"), false);
  const victoryOverlay = document.querySelector("[data-victory-overlay]");
  assert.equal(victoryOverlay.hidden, false);
  assert.equal(document.querySelector("[data-victory-name]").textContent, "Maya");
  assert.equal(document.querySelector("[data-victory-fighter]").textContent, "🐉");
  assert.match(document.querySelector("[data-victory-sheet]").textContent, /New Game/i);
  assert.ok(cells.every((cell) => cell.disabled));

  document.querySelector("[data-victory-new-game]").click();
  assert.equal(victoryOverlay.hidden, true);
  assert.ok(cells.every((cell) => cell.textContent === ""));
  dom.window.close();
});

test("uses Neon Arena as the only theme", async () => {
  const dom = await loadApp();

  assert.equal(document.body.dataset.theme, "neon");
  assert.equal(document.documentElement.dataset.theme, "neon");
  assert.equal(document.querySelectorAll("[data-theme-choice]").length, 0);
  assert.equal(document.querySelector(".theme-picker"), null);
  assert.ok(document.querySelector(".game-header [data-sound-toggle]"));
  assert.equal(JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).theme, "neon");
  dom.window.close();
});

test("offers a persistent sound toggle", async () => {
  const dom = await loadApp();
  const button = document.querySelector("[data-sound-toggle]");
  assert.equal(button.getAttribute("aria-pressed"), "true");
  button.click();
  assert.equal(button.getAttribute("aria-pressed"), "false");
  assert.equal(JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).soundEnabled, false);
  dom.window.close();
});

test("opens fighter setup and resets the board after saving changes", async () => {
  const dom = await loadApp();
  document.querySelector("[data-cell]").click();
  document.querySelector("[data-edit-players]").click();

  const dialog = document.querySelector("[data-fighter-dialog]");
  assert.equal(dialog.open, true);
  document.querySelector('[data-name-input="0"]').value = "Avery";
  document.querySelector('[data-fighter-options="0"] [aria-label="Rocket"]').click();
  dialog.returnValue = "save";
  dialog.dispatchEvent(new Event("close"));

  assert.equal(document.querySelector('[data-player-name="0"]').textContent, "Avery");
  assert.equal(document.querySelector('[data-player-fighter="0"]').textContent, "🚀");
  assert.ok([...document.querySelectorAll("[data-cell]")].every((cell) => cell.textContent === ""));
  dom.window.close();
});

test("prompts for fighter setup until both players are saved", async () => {
  const dom = await loadApp();
  const overlay = document.querySelector("[data-setup-overlay]");
  const dialog = document.querySelector("[data-fighter-dialog]");

  assert.equal(overlay.hidden, false);
  assert.match(overlay.textContent, /Give both players a name and choose their objects/i);
  document.querySelector("[data-setup-fighters]").click();
  assert.equal(overlay.hidden, true);
  assert.equal(dialog.open, true);

  dialog.returnValue = "cancel";
  dialog.dispatchEvent(new Event("close"));
  assert.equal(overlay.hidden, false);

  document.querySelector("[data-setup-fighters]").click();
  document.querySelector('[data-name-input="0"]').value = "Nova";
  dialog.returnValue = "save";
  dialog.dispatchEvent(new Event("close"));

  assert.equal(overlay.hidden, true);
  assert.equal(JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).fightersConfigured, true);
  dom.window.close();
});

test("consumes Jumble once and restores controls when animations are unavailable", async () => {
  const originalRandom = Math.random;
  Math.random = () => 0;
  const dom = await loadApp();
  const cells = [...document.querySelectorAll("[data-cell]")];

  cells[4].click();
  cells[3].click();
  cells[5].click();
  const jumble = document.querySelector('[data-jumble-power="1"]');
  assert.equal(jumble.hidden, false);
  jumble.click();
  Math.random = originalRandom;

  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(jumble.hidden, true);
  assert.equal(document.querySelector("[data-board]").hasAttribute("aria-busy"), false);
  assert.ok(cells.some((cell) => !cell.disabled));
  dom.window.close();
});

test("lets the Tornado owner choose and clear a column once", async () => {
  const originalRandom = Math.random;
  Math.random = () => 0;
  const dom = await loadApp();
  const cells = [...document.querySelectorAll("[data-cell]")];

  cells[4].click();
  cells[0].click();
  const tornado = document.querySelector('[data-tornado-power="0"]');
  assert.equal(tornado.hidden, false);
  assert.equal(tornado.disabled, false);

  tornado.click();
  assert.match(document.querySelector("[data-status]").textContent, /choose a column/i);
  assert.equal(cells[4].disabled, false);
  cells[8].click();
  Math.random = originalRandom;

  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(tornado.hidden, true);
  assert.equal(cells[0].textContent, "");
  assert.equal(cells[4].textContent, "");
  assert.equal(document.querySelector("[data-board]").hasAttribute("aria-busy"), false);
  assert.match(document.querySelector("[data-status]").textContent, /Maya’s turn/);
  dom.window.close();
});

test("shows a prominent draw sheet and starts the next round from it", async () => {
  const dom = await loadApp();
  const cells = [...document.querySelectorAll("[data-cell]")];
  [0, 2, 1, 3, 6, 4, 7, 5, 8, 10, 9, 11, 14, 12, 15, 13].forEach((index) => cells[index].click());

  const overlay = document.querySelector("[data-draw-overlay]");
  assert.equal(overlay.hidden, false);
  assert.match(document.querySelector("[data-draw-sheet]").textContent, /It’s a draw/i);
  assert.match(document.querySelector("[data-draw-sheet]").textContent, /Great match\. Ready for another\?/);

  document.querySelector("[data-draw-next]").click();
  assert.equal(overlay.hidden, true);
  assert.ok(cells.every((cell) => cell.textContent === ""));
  assert.match(document.querySelector("[data-status]").textContent, /Leo’s turn/);
  dom.window.close();
});
