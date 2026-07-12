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
  assert.ok(cells.every((cell) => cell.disabled));
  dom.window.close();
});

test("changes themes and persists the selection", async () => {
  const dom = await loadApp();
  document.querySelector('[data-theme-choice="cozy"]').click();

  assert.equal(document.body.dataset.theme, "cozy");
  assert.equal(document.querySelector('[data-theme-choice="cozy"]').getAttribute("aria-pressed"), "true");
  assert.equal(JSON.parse(localStorage.getItem("tic-tac-combat-settings-v1")).theme, "cozy");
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
