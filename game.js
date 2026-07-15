import { activateJumble, activateTornado, createRound, fireRandomBullet, playMove } from "./game-logic.js";
import { createSoundEngine } from "./theme-sounds.js";

const STORAGE_KEY = "tic-tac-combat-settings-v1";
const THEME_COLOR = "#080b21";
const POWER_BUTTON_SELECTOR = "[data-bullet-power], [data-jumble-power], [data-tornado-power]";
const FIGHTERS = [
  { icon: "🐉", name: "Dragon" },
  { icon: "🦊", name: "Fox" },
  { icon: "🚀", name: "Rocket" },
  { icon: "⚽", name: "Football" },
  { icon: "🍕", name: "Pizza" },
  { icon: "👑", name: "Crown" },
  { icon: "🌻", name: "Sunflower" },
  { icon: "🍄", name: "Mushroom" },
  { icon: "👾", name: "Alien" },
  { icon: "💎", name: "Diamond" },
  { icon: "⚡", name: "Lightning" },
  { icon: "🍔", name: "Burger" },
];

const defaults = {
  theme: "neon",
  soundEnabled: true,
  players: [
    { name: "Maya", fighter: "🐉", score: 0 },
    { name: "Leo", fighter: "🦊", score: 0 },
  ],
};

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return structuredClone(defaults);
    const hasCustomizedNames = defaults.players.some((fallback, index) => {
      const savedPlayer = saved.players?.[index];
      return typeof savedPlayer?.name === "string" && savedPlayer.name !== fallback.name;
    });
    return {
      theme: "neon",
      soundEnabled: saved.soundEnabled !== false,
      fightersConfigured: saved.fightersConfigured === true || hasCustomizedNames,
      players: defaults.players.map((fallback, index) => ({ ...fallback, ...saved.players?.[index] })),
    };
  } catch {
    return structuredClone(defaults);
  }
}

let settings = readSettings();
let startingPlayer = 0;
let round = createRound(startingPlayer);
let draftFighters = settings.players.map((player) => player.fighter);
let powerAnimationActive = false;
let statusTimer = null;
let drawSheetVisible = false;
let victorySheetVisible = false;
let tornadoTargetingPlayer = null;

const cells = [...document.querySelectorAll("[data-cell]")];
const appShell = document.querySelector(".app-shell");
const dialog = document.querySelector("[data-fighter-dialog]");
const setupOverlay = document.querySelector("[data-setup-overlay]");
const setupFightersButton = document.querySelector("[data-setup-fighters]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const boardElement = document.querySelector("[data-board]");
const drawOverlay = document.querySelector("[data-draw-overlay]");
const drawNextButton = document.querySelector("[data-draw-next]");
const victoryOverlay = document.querySelector("[data-victory-overlay]");
const victoryNewGameButton = document.querySelector("[data-victory-new-game]");
const winConnection = document.querySelector("[data-win-connection]");
const winLines = [document.querySelector("[data-win-line-glow]"), document.querySelector("[data-win-line]")];
const winNodes = [...document.querySelectorAll("[data-win-nodes] circle")];
const sounds = createSoundEngine({
  getTheme: () => settings.theme,
  isEnabled: () => settings.soundEnabled,
});

function syncStandaloneMode() {
  const isStandalone = window.navigator.standalone === true
    || window.matchMedia?.("(display-mode: standalone)").matches === true;
  document.documentElement.classList.toggle("is-standalone", isStandalone);
}

syncStandaloneMode();
window.addEventListener("pageshow", syncStandaloneMode);

function saveSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function showSetupPrompt() {
  setupOverlay.hidden = false;
  appShell.inert = true;
  document.body.classList.add("has-setup-prompt");
  window.requestAnimationFrame(() => {
    if (settings.fightersConfigured || setupOverlay.hidden) return;
    setupOverlay.classList.add("is-visible");
    setupFightersButton.focus({ preventScroll: true });
  });
}

function hideSetupPrompt() {
  setupOverlay.classList.remove("is-visible");
  setupOverlay.hidden = true;
  appShell.inert = false;
  document.body.classList.remove("has-setup-prompt");
}

function applyNeonArena() {
  settings.theme = "neon";
  document.body.dataset.theme = "neon";
  document.documentElement.dataset.theme = "neon";
  themeColor.content = THEME_COLOR;
  saveSettings();
}

function updateSoundButton() {
  const button = document.querySelector("[data-sound-toggle]");
  button.setAttribute("aria-pressed", String(settings.soundEnabled));
  button.setAttribute("aria-label", settings.soundEnabled ? "Mute sounds" : "Turn sounds on");
  button.title = settings.soundEnabled ? "Mute sounds" : "Turn sounds on";
  button.querySelector("[data-sound-icon]").textContent = settings.soundEnabled ? "🔊" : "🔇";
}

function renderPlayers() {
  settings.players.forEach((player, index) => {
    document.querySelector(`[data-player-name="${index}"]`).textContent = player.name;
    document.querySelector(`[data-player-fighter="${index}"]`).textContent = player.fighter;
    const score = document.querySelector(`[data-player-score="${index}"]`);
    score.textContent = String(player.score);
    score.setAttribute("aria-label", `${player.score} ${player.score === 1 ? "win" : "wins"}`);
    document.querySelector(`[data-name-input="${index}"]`).value = player.name;
    const card = document.querySelector(`[data-player-card="${index}"]`);
    const isTurn = !round.isOver && round.currentPlayer === index;
    card.classList.toggle("is-current", isTurn);
    const bulletCount = round.bullets[index];
    const bulletButton = document.querySelector(`[data-bullet-power="${index}"]`);
    bulletButton.hidden = bulletCount === 0;
    bulletButton.disabled = powerAnimationActive || tornadoTargetingPlayer !== null || round.isOver || !isTurn || bulletCount === 0;
    bulletButton.classList.toggle("is-ready", isTurn && bulletCount > 0 && !powerAnimationActive && tornadoTargetingPlayer === null);
    bulletButton.setAttribute(
      "aria-label",
      bulletCount === 0
        ? `${player.name} has no Random Bullets`
        : `${player.name} has ${bulletCount} Random ${bulletCount === 1 ? "Bullet" : "Bullets"}. Fire now`,
    );
    document.querySelector(`[data-bullet-count="${index}"]`).textContent = String(bulletCount);
    const jumbleCount = round.jumbles[index];
    const jumbleButton = document.querySelector(`[data-jumble-power="${index}"]`);
    jumbleButton.hidden = jumbleCount === 0;
    jumbleButton.disabled = powerAnimationActive || tornadoTargetingPlayer !== null || round.isOver || !isTurn || jumbleCount === 0;
    jumbleButton.classList.toggle("is-ready", isTurn && jumbleCount > 0 && !powerAnimationActive && tornadoTargetingPlayer === null);
    jumbleButton.setAttribute(
      "aria-label",
      jumbleCount === 0
        ? `${player.name} has no Jumbles`
        : `${player.name} has ${jumbleCount} ${jumbleCount === 1 ? "Jumble" : "Jumbles"}. Activate now`,
    );
    document.querySelector(`[data-jumble-count="${index}"]`).textContent = String(jumbleCount);
    const tornadoCount = round.tornadoes[index];
    const tornadoButton = document.querySelector(`[data-tornado-power="${index}"]`);
    const isChoosingTornadoColumn = tornadoTargetingPlayer === index;
    tornadoButton.hidden = tornadoCount === 0;
    tornadoButton.disabled = powerAnimationActive || round.isOver || !isTurn || tornadoCount === 0;
    tornadoButton.classList.toggle("is-ready", isTurn && tornadoCount > 0 && !powerAnimationActive);
    tornadoButton.classList.toggle("is-targeting", isChoosingTornadoColumn);
    tornadoButton.setAttribute("aria-pressed", String(isChoosingTornadoColumn));
    tornadoButton.setAttribute(
      "aria-label",
      tornadoCount === 0
        ? `${player.name} has no Tornadoes`
        : isChoosingTornadoColumn
          ? `${player.name} is choosing a column for Tornado. Cancel selection`
          : `${player.name} has one Tornado. Choose a column`,
    );
    document.querySelector(`[data-tornado-count="${index}"]`).textContent = String(tornadoCount);
    const hasPowerUp = bulletCount > 0 || jumbleCount > 0 || tornadoCount > 0;
    card.classList.toggle("has-power-up", hasPowerUp);
    const tray = document.querySelector(`[data-power-tray="${index}"]`);
    tray.classList.toggle("has-power-up", hasPowerUp);
    tray.setAttribute("aria-label", `${player.name}'s power-ups`);
    document.querySelector(`[data-turn-badge="${index}"]`).hidden = !isTurn;
  });
}

function renderStatus() {
  const status = document.querySelector("[data-status]");
  const kicker = document.querySelector("[data-status-kicker]");

  if (tornadoTargetingPlayer !== null) {
    const player = settings.players[tornadoTargetingPlayer];
    kicker.textContent = "Tornado ready • tap a column";
    status.innerHTML = `<span>🌪️</span> ${escapeHtml(player.name)}, choose a column`;
  } else if (round.winner !== null) {
    const winner = settings.players[round.winner];
    kicker.textContent = round.lastJumble?.bothPlayersWin ? "Double four • defender wins" : "Four in a row!";
    status.innerHTML = `<span>${winner.fighter}</span> ${escapeHtml(winner.name)} wins!`;
  } else if (round.isDraw) {
    kicker.textContent = "Board full";
    status.innerHTML = "<span>🤝</span> It’s a draw";
  } else {
    const player = settings.players[round.currentPlayer];
    kicker.textContent = round.board.every((cell) => cell === null) ? "Round ready" : "Battle in progress";
    status.innerHTML = `<span>${player.fighter}</span> ${escapeHtml(player.name)}’s turn`;
  }
}

function renderBoard() {
  const isTornadoTargeting = tornadoTargetingPlayer !== null;
  boardElement.classList.toggle("is-tornado-targeting", isTornadoTargeting);
  cells.forEach((cell, index) => {
    const owner = round.board[index];
    const isWinning = round.winningLine.includes(index);
    cell.textContent = owner === null ? "" : settings.players[owner].fighter;
    cell.dataset.owner = owner === null ? "" : String(owner);
    cell.classList.toggle("is-filled", owner !== null);
    cell.classList.toggle("is-winning", isWinning);
    cell.classList.toggle("is-tornado-target", isTornadoTargeting);
    cell.disabled = powerAnimationActive || round.isOver || (!isTornadoTargeting && owner !== null);
    cell.setAttribute(
      "aria-label",
      isTornadoTargeting
        ? `Clear column ${(index % 4) + 1} with Tornado`
        : owner === null
          ? `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}, empty`
          : `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}, ${settings.players[owner].name}`,
    );
  });
  renderWinConnection();
}

function renderDrawSheet() {
  const shouldShow = round.isDraw;
  if (shouldShow === drawSheetVisible) return;
  drawSheetVisible = shouldShow;
  document.body.classList.toggle("has-draw-sheet", shouldShow);

  if (!shouldShow) {
    drawOverlay.classList.remove("is-visible");
    drawOverlay.hidden = true;
    return;
  }

  drawOverlay.hidden = false;
  window.requestAnimationFrame(() => {
    if (!round.isDraw) return;
    drawOverlay.classList.add("is-visible");
    drawNextButton.focus({ preventScroll: true });
  });
}

function renderVictorySheet() {
  const shouldShow = round.winner !== null;
  if (shouldShow) {
    const winner = settings.players[round.winner];
    victoryOverlay.dataset.winner = String(round.winner);
    document.querySelector("[data-victory-name]").textContent = winner.name;
    document.querySelector("[data-victory-fighter]").textContent = winner.fighter;
  }

  if (shouldShow === victorySheetVisible) return;
  victorySheetVisible = shouldShow;
  document.body.classList.toggle("has-victory-sheet", shouldShow);

  if (!shouldShow) {
    victoryOverlay.classList.remove("is-visible");
    victoryOverlay.hidden = true;
    return;
  }

  victoryOverlay.hidden = false;
  fitVictoryName();
  window.requestAnimationFrame(() => {
    if (round.winner === null) return;
    fitVictoryName();
    victoryOverlay.classList.add("is-visible");
    victoryNewGameButton.focus({ preventScroll: true });
  });
}

function fitVictoryName() {
  const name = document.querySelector("[data-victory-name]");
  name.style.removeProperty("font-size");

  if (name.clientWidth <= 0 || name.scrollWidth <= name.clientWidth + 1) return;

  let fontSize = Number.parseFloat(window.getComputedStyle(name).fontSize);
  const minimumFontSize = 20;

  for (let attempt = 0; attempt < 4 && name.scrollWidth > name.clientWidth + 1; attempt += 1) {
    const scale = name.clientWidth / name.scrollWidth;
    fontSize = Math.max(minimumFontSize, Math.floor(fontSize * scale * 0.97));
    name.style.fontSize = `${fontSize}px`;
  }
}

function clearStatusAnnouncement() {
  if (statusTimer !== null) {
    window.clearTimeout(statusTimer);
    statusTimer = null;
  }
}

async function showPowerUpPickup({ player, cell, type }) {
  const powerUp = {
    bullet: { icon: ".random-bullet-icon", message: "<span>⚡</span> Random Bullet!" },
    jumble: { icon: ".jumble-icon", message: "<span>🔀</span> Jumble!" },
    tornado: { icon: ".tornado-icon", message: "<span>🌪️</span> Tornado!" },
  }[type];
  const button = document.querySelector(`[data-${type}-power="${player}"]`);
  const sourceRect = cells[cell].getBoundingClientRect();
  const targetRect = button.getBoundingClientRect();
  const source = { x: sourceRect.left + sourceRect.width / 2, y: sourceRect.top + sourceRect.height / 2 };
  const center = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const target = { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 };
  const icon = button.querySelector(powerUp.icon).cloneNode(true);
  if (type === "bullet") icon.classList.add("is-flying");
  const flight = document.createElement("span");
  flight.className = `power-pickup-flight power-pickup-flight--${type}`;
  flight.setAttribute("aria-hidden", "true");
  flight.style.left = `${source.x}px`;
  flight.style.top = `${source.y}px`;
  flight.style.setProperty("--pickup-start-x", `${source.x}px`);
  flight.style.setProperty("--pickup-start-y", `${source.y}px`);
  flight.style.setProperty("--pickup-lift-y", `${source.y - 12}px`);
  flight.style.setProperty("--pickup-center-x", `${center.x}px`);
  flight.style.setProperty("--pickup-center-y", `${center.y}px`);
  flight.style.setProperty("--pickup-target-x", `${target.x}px`);
  flight.style.setProperty("--pickup-target-y", `${target.y}px`);
  flight.append(icon);
  document.body.append(flight);

  clearStatusAnnouncement();
  document.querySelector("[data-status-kicker]").textContent = "Power-up found";
  document.querySelector("[data-status]").innerHTML = powerUp.message;
  sounds.playBulletPickup(player);

  const duration = prefersReducedMotion() ? 140 : 1180;
  flight.style.setProperty("--pickup-duration", `${duration}ms`);
  void flight.offsetWidth;
  flight.classList.add("is-flying");
  const pickupAnimation = waitForCssAnimation(flight, "power-pickup-reveal", duration + 500);
  if (pickupAnimation) await pickupAnimation;

  flight.remove();
  button.classList.add("is-receiving");
  window.setTimeout(() => button.classList.remove("is-receiving"), 560);
  navigator.vibrate?.([18, 18, 32]);
  powerAnimationActive = false;
  boardElement.removeAttribute("aria-busy");
  render();
}

function renderWinConnection() {
  const hasWinner = round.winningLine.length === 4;
  boardElement.classList.toggle("has-winner", hasWinner);
  boardElement.dataset.winner = hasWinner ? String(round.winner) : "";

  if (!hasWinner) {
    winConnection.classList.remove("is-visible");
    winConnection.setAttribute("hidden", "");
    return;
  }

  winConnection.removeAttribute("hidden");
  window.requestAnimationFrame(() => {
    const boardRect = boardElement.getBoundingClientRect();
    const winningCells = round.winningLine.map((index) => cells[index].getBoundingClientRect());
    const centers = winningCells.map((rect) => ({
      x: rect.left - boardRect.left + rect.width / 2,
      y: rect.top - boardRect.top + rect.height / 2,
      radius: rect.width * 0.38,
    }));
    const first = centers[0];
    const last = centers.at(-1);

    winConnection.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
    winLines.forEach((line) => {
      line.setAttribute("x1", first.x);
      line.setAttribute("y1", first.y);
      line.setAttribute("x2", last.x);
      line.setAttribute("y2", last.y);
    });
    winNodes.forEach((node, index) => {
      node.setAttribute("cx", centers[index].x);
      node.setAttribute("cy", centers[index].y);
      node.setAttribute("r", centers[index].radius);
    });

    winConnection.classList.remove("is-visible");
    void winConnection.getBoundingClientRect();
    winConnection.classList.add("is-visible");
  });
}

function showClaimEffect(cell, player) {
  const boardRect = boardElement.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();
  const effect = document.createElement("span");
  effect.className = `claim-effect claim-effect--player-${player + 1}`;
  effect.setAttribute("aria-hidden", "true");
  effect.style.left = `${cellRect.left - boardRect.left + cellRect.width / 2}px`;
  effect.style.top = `${cellRect.top - boardRect.top + cellRect.height / 2}px`;
  effect.style.setProperty("--claim-size", `${cellRect.width}px`);
  effect.innerHTML = `<i class="claim-effect__ring"></i>${Array.from({ length: 8 }, (_, index) => `<i class="claim-effect__spark" style="--spark:${index}"></i>`).join("")}`;
  boardElement.append(effect);
  effect.addEventListener("animationend", (event) => {
    if (event.target === effect) effect.remove();
  });
  window.setTimeout(() => effect.remove(), 900);
}

function render() {
  renderPlayers();
  renderStatus();
  renderBoard();
  renderDrawSheet();
  renderVictorySheet();
}

function startNewRound() {
  if (powerAnimationActive) return;
  clearStatusAnnouncement();
  tornadoTargetingPlayer = null;
  startingPlayer = 1 - startingPlayer;
  round = createRound(startingPlayer);
  render();
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function waitForPaint() {
  return new Promise((resolve) => {
    const schedule = window.requestAnimationFrame?.bind(window)
      ?? ((callback) => window.setTimeout(callback, 16));
    schedule(() => resolve());
  });
}

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function playElementAnimation(element, keyframes, options) {
  if (typeof element?.animate !== "function") return Promise.resolve();

  try {
    const animation = element.animate(keyframes, options);
    const maximumWait = Number(options.duration || 0) + Number(options.delay || 0) + 500;
    return new Promise((resolve) => {
      let completed = false;
      const finish = () => {
        if (completed) return;
        completed = true;
        window.clearTimeout(timeout);
        resolve();
      };
      const timeout = window.setTimeout(finish, maximumWait);

      if (animation?.finished && typeof animation.finished.then === "function") {
        animation.finished.then(finish, finish);
      } else if (animation) {
        animation.onfinish = finish;
        animation.oncancel = finish;
      } else {
        finish();
      }
    });
  } catch {
    return Promise.resolve();
  }
}

function waitForCssAnimation(element, animationName, maximumWait) {
  if (document.styleSheets.length === 0) return null;

  return new Promise((resolve) => {
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      window.clearTimeout(timeout);
      element.removeEventListener("animationend", handleAnimationEnd);
      element.removeEventListener("animationcancel", handleAnimationEnd);
      resolve();
    };
    const handleAnimationEnd = (event) => {
      if (event.animationName === animationName) finish();
    };
    const timeout = window.setTimeout(finish, maximumWait);
    element.addEventListener("animationend", handleAnimationEnd);
    element.addEventListener("animationcancel", handleAnimationEnd);
  });
}

async function launchRandomBullet(playerIndex) {
  if (powerAnimationActive || tornadoTargetingPlayer !== null || round.isOver || round.currentPlayer !== playerIndex) return;

  const sourceButton = document.querySelector(`[data-bullet-power="${playerIndex}"]`);
  const nextRound = fireRandomBullet(round);
  if (nextRound === round) return;

  clearStatusAnnouncement();
  powerAnimationActive = true;
  const targetIndex = nextRound.lastBullet.cell;
  const targetCell = cells[targetIndex];
  const sourceRect = sourceButton.getBoundingClientRect();
  const targetRect = targetCell.getBoundingClientRect();
  const start = { x: sourceRect.left + sourceRect.width / 2, y: sourceRect.top + sourceRect.height / 2 };
  const target = { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 };
  const projectile = sourceButton.querySelector(".random-bullet-icon").cloneNode(true);
  projectile.classList.add("random-bullet-projectile", "is-flying");
  projectile.dataset.player = String(playerIndex);
  projectile.style.left = `${start.x}px`;
  projectile.style.top = `${start.y}px`;
  document.body.append(projectile);

  boardElement.setAttribute("aria-busy", "true");
  cells.forEach((cell) => { cell.disabled = true; });
  document.querySelectorAll(POWER_BUTTON_SELECTOR).forEach((button) => { button.disabled = true; });
  document.querySelector("[data-status-kicker]").textContent = "Random Bullet fired";
  document.querySelector("[data-status]").innerHTML = `<span>⚡</span> ${escapeHtml(settings.players[playerIndex].name)} lets it fly!`;
  sounds.playBulletLaunch(playerIndex);
  round = nextRound;

  const reducedMotion = prefersReducedMotion();
  const duration = reducedMotion ? 120 : 720;
  await playElementAnimation(
    projectile,
    [
      { left: `${start.x}px`, top: `${start.y}px`, transform: "translate(-50%, -50%) scale(.48) rotate(0deg)" },
      { left: `${start.x + (target.x - start.x) * 0.52}px`, top: `${Math.min(start.y, target.y) - 65}px`, transform: "translate(-50%, -50%) scale(.9) rotate(24deg)", offset: 0.52 },
      { left: `${target.x}px`, top: `${target.y}px`, transform: "translate(-50%, -50%) scale(.68) rotate(68deg)" },
    ],
    { duration, easing: "cubic-bezier(.2,.72,.22,1)", fill: "forwards" },
  );

  const explosion = document.createElement("span");
  explosion.className = "random-bullet-explosion";
  explosion.setAttribute("aria-hidden", "true");
  explosion.style.left = `${target.x}px`;
  explosion.style.top = `${target.y}px`;
  document.body.append(explosion);
  projectile.remove();
  targetCell.textContent = "";
  targetCell.dataset.owner = "";
  targetCell.classList.remove("is-filled");
  targetCell.classList.add("is-bullet-hit");
  sounds.playBulletExplosion(nextRound.lastBullet.removedPlayer);
  navigator.vibrate?.([35, 20, 55]);

  document.querySelector("[data-status-kicker]").textContent = "Random target hit";
  document.querySelector("[data-status]").innerHTML = nextRound.lastBullet.removedPlayer === null
    ? "<span>💥</span> Empty square—kaboom!"
    : `<span>💥</span> ${escapeHtml(settings.players[nextRound.lastBullet.removedPlayer].name)}’s fighter was blasted!`;

  await wait(reducedMotion ? 120 : 620);
  explosion.remove();
  targetCell.classList.remove("is-bullet-hit");
  powerAnimationActive = false;
  boardElement.removeAttribute("aria-busy");
  render();
}

async function launchJumble(playerIndex) {
  if (powerAnimationActive || tornadoTargetingPlayer !== null || round.isOver || round.currentPlayer !== playerIndex) return;

  const nextRound = activateJumble(round);
  if (nextRound === round) return;

  clearStatusAnnouncement();
  powerAnimationActive = true;
  round = nextRound;
  renderPlayers();

  const pieces = [];
  let animationLayer = null;
  let vortex = null;

  try {
    boardElement.setAttribute("aria-busy", "true");
    boardElement.classList.add("is-jumbling");
    cells.forEach((cell) => { cell.disabled = true; });
    document.querySelectorAll(POWER_BUTTON_SELECTOR).forEach((button) => { button.disabled = true; });

    const boardRect = boardElement.getBoundingClientRect();
    const center = { x: boardRect.left + boardRect.width / 2, y: boardRect.top + boardRect.height / 2 };
    animationLayer = document.createElement("div");
    animationLayer.className = "jumble-animation-layer";
    animationLayer.setAttribute("aria-hidden", "true");
    document.body.append(animationLayer);
    vortex = document.createElement("span");
    vortex.className = "jumble-vortex";
    vortex.setAttribute("aria-hidden", "true");
    vortex.style.left = `${center.x}px`;
    vortex.style.top = `${center.y}px`;
    vortex.style.width = `${boardRect.width * 0.72}px`;
    vortex.style.height = `${boardRect.height * 0.72}px`;
    animationLayer.append(vortex);

    nextRound.lastJumble.moves.forEach(({ owner, from, to }, index) => {
      const sourceRect = cells[from].getBoundingClientRect();
      const targetRect = cells[to].getBoundingClientRect();
      const source = { x: sourceRect.left + sourceRect.width / 2, y: sourceRect.top + sourceRect.height / 2 };
      const target = { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 };
      const angle = (index / Math.max(1, nextRound.lastJumble.moves.length)) * Math.PI * 2;
      const piece = document.createElement("span");
      piece.className = "jumble-piece";
      piece.setAttribute("aria-hidden", "true");
      piece.textContent = settings.players[owner].fighter;
      piece.style.left = `${source.x}px`;
      piece.style.top = `${source.y}px`;
      piece.style.width = `${sourceRect.width}px`;
      piece.style.height = `${sourceRect.height}px`;
      piece.style.fontSize = `${sourceRect.width * 0.62}px`;
      piece.dataset.player = String(owner);
      animationLayer.append(piece);
      cells[from].classList.add("is-jumble-source");
      pieces.push({ piece, source, target, angle, index });
    });

    document.querySelector("[data-status-kicker]").textContent = "Jumble activated";
    document.querySelector("[data-status]").innerHTML = `<span>🔀</span> ${escapeHtml(settings.players[playerIndex].name)} shakes the arena!`;
    sounds.playJumble?.(playerIndex);
    navigator.vibrate?.([20, 25, 20, 25, 45]);

    const reducedMotion = prefersReducedMotion();
    const duration = reducedMotion ? 320 : 1650;
    pieces.forEach(({ piece, source, target, angle, index }) => {
      const orbitOne = {
        x: center.x + Math.cos(angle + 1.2) * boardRect.width * 0.34,
        y: center.y + Math.sin(angle + 1.2) * boardRect.height * 0.3,
      };
      const orbitTwo = {
        x: center.x + Math.cos(angle + 3.75) * boardRect.width * 0.38,
        y: center.y + Math.sin(angle + 3.75) * boardRect.height * 0.34,
      };
      const spin = index % 2 === 0 ? 520 : -500;
      piece.style.setProperty("--jumble-source-x", `${source.x}px`);
      piece.style.setProperty("--jumble-source-y", `${source.y}px`);
      piece.style.setProperty("--jumble-lift-y", `${source.y - sourceRectLift(boardRect)}px`);
      piece.style.setProperty("--jumble-orbit-one-x", `${orbitOne.x}px`);
      piece.style.setProperty("--jumble-orbit-one-y", `${orbitOne.y}px`);
      piece.style.setProperty("--jumble-orbit-two-x", `${orbitTwo.x}px`);
      piece.style.setProperty("--jumble-orbit-two-y", `${orbitTwo.y}px`);
      piece.style.setProperty("--jumble-target-x", `${target.x}px`);
      piece.style.setProperty("--jumble-target-y", `${target.y}px`);
      piece.style.setProperty("--jumble-target-hover-y", `${target.y - 20}px`);
      piece.style.setProperty("--jumble-spin-05", `${spin * 0.05}deg`);
      piece.style.setProperty("--jumble-spin-42", `${spin * 0.42}deg`);
      piece.style.setProperty("--jumble-spin-76", `${spin * 0.76}deg`);
      piece.style.setProperty("--jumble-spin-94", `${spin * 0.94}deg`);
      piece.style.setProperty("--jumble-spin", `${spin}deg`);
      piece.style.setProperty("--jumble-duration", `${duration}ms`);
      piece.style.setProperty("--jumble-delay", `${reducedMotion ? 0 : index * 42}ms`);
    });

    await waitForPaint();
    void animationLayer.offsetWidth;
    const flights = pieces.map(({ piece, index }) => {
      piece.classList.add("is-flying");
      return waitForCssAnimation(
        piece,
        "jumble-piece-flight",
        duration + (reducedMotion ? 0 : index * 42) + 500,
      );
    });
    await Promise.all(flights);
  } catch (error) {
    console.error("Jumble animation failed; restoring game controls.", error);
  } finally {
    pieces.forEach(({ piece }) => piece.remove());
    animationLayer?.remove();
    cells.forEach((cell) => cell.classList.remove("is-jumble-source"));
    boardElement.classList.remove("is-jumbling");
    boardElement.removeAttribute("aria-busy");
    powerAnimationActive = false;

    if (round.winner !== null) {
      settings.players[round.winner].score += 1;
      saveSettings();
    }
    render();

    if (round.winner !== null) sounds.playWin(round.winner);
    else sounds.playJumbleLand?.();
  }
}

function setTornadoHoveredColumn(column = null) {
  cells.forEach((cell, index) => {
    cell.classList.toggle("is-tornado-column-hover", column !== null && index % 4 === column);
  });
}

function toggleTornadoTargeting(playerIndex) {
  if (
    powerAnimationActive
    || round.isOver
    || round.currentPlayer !== playerIndex
    || round.tornadoes[playerIndex] <= 0
  ) {
    return;
  }

  tornadoTargetingPlayer = tornadoTargetingPlayer === playerIndex ? null : playerIndex;
  setTornadoHoveredColumn();
  clearStatusAnnouncement();
  render();
  if (tornadoTargetingPlayer !== null) {
    cells[0].focus({ preventScroll: true });
  }
}

async function launchTornado(playerIndex, column) {
  if (
    powerAnimationActive
    || round.isOver
    || tornadoTargetingPlayer !== playerIndex
    || round.currentPlayer !== playerIndex
  ) {
    return;
  }

  const sourceButton = document.querySelector(`[data-tornado-power="${playerIndex}"]`);
  const sourceRect = sourceButton.getBoundingClientRect();
  const nextRound = activateTornado(round, column);
  if (nextRound === round) return;

  const columnCells = cells.filter((_, index) => index % 4 === column);
  const columnRects = columnCells.map((cell) => cell.getBoundingClientRect());
  const firstRect = columnRects[0];
  const lastRect = columnRects.at(-1);
  const start = {
    x: sourceRect.left + sourceRect.width / 2,
    y: sourceRect.top + sourceRect.height / 2,
  };
  const columnX = firstRect.left + firstRect.width / 2;
  const approachY = firstRect.top - firstRect.height * 0.38;
  const boardExitY = lastRect.bottom + lastRect.height * 0.62;
  const screenExitY = window.innerHeight + Math.max(100, lastRect.height * 1.2);
  const reducedMotion = prefersReducedMotion();
  const duration = reducedMotion ? 560 : 2500;
  const pieceDuration = reducedMotion ? 360 : 980;
  const firstImpact = reducedMotion ? 110 : 610;
  const impactGap = reducedMotion ? 60 : 330;

  clearStatusAnnouncement();
  tornadoTargetingPlayer = null;
  setTornadoHoveredColumn();
  powerAnimationActive = true;
  round = nextRound;
  renderPlayers();

  let animationLayer = null;
  let tornado = null;
  let stopWind = () => {};
  const pieces = [];

  try {
    boardElement.setAttribute("aria-busy", "true");
    boardElement.classList.add("is-tornado-active");
    cells.forEach((cell) => { cell.disabled = true; });
    document.querySelectorAll(POWER_BUTTON_SELECTOR).forEach((button) => { button.disabled = true; });

    animationLayer = document.createElement("div");
    animationLayer.className = "tornado-animation-layer";
    animationLayer.setAttribute("aria-hidden", "true");
    document.body.append(animationLayer);

    tornado = document.createElement("span");
    tornado.className = "tornado-funnel";
    tornado.innerHTML = '<span class="tornado-funnel__emoji">🌪️</span><i></i><i></i>';
    tornado.style.left = `${start.x}px`;
    tornado.style.top = `${start.y}px`;
    tornado.style.fontSize = `${Math.max(58, firstRect.width * 0.82)}px`;
    tornado.style.setProperty("--tornado-start-x", `${start.x}px`);
    tornado.style.setProperty("--tornado-start-y", `${start.y}px`);
    tornado.style.setProperty("--tornado-column-x", `${columnX}px`);
    tornado.style.setProperty("--tornado-approach-y", `${approachY}px`);
    tornado.style.setProperty("--tornado-board-exit-y", `${boardExitY}px`);
    tornado.style.setProperty("--tornado-screen-exit-y", `${screenExitY}px`);
    tornado.style.setProperty("--tornado-duration", `${duration}ms`);
    animationLayer.append(tornado);

    nextRound.lastTornado.removed.forEach(({ cell, owner }, pieceIndex) => {
      const row = Math.floor(cell / 4);
      const cellElement = cells[cell];
      const rect = cellElement.getBoundingClientRect();
      const source = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      const direction = row % 2 === 0 ? -1 : 1;
      const fliesToSide = row === 1 || row === 2;
      const targetX = fliesToSide
        ? row === 1 ? -rect.width * 1.8 : window.innerWidth + rect.width * 1.8
        : window.innerWidth / 2 + direction * rect.width * (0.65 + pieceIndex * 0.16);
      const targetY = fliesToSide
        ? source.y - rect.height * (0.7 + row * 0.16)
        : Math.max(90, window.innerHeight * (row === 0 ? 0.3 : 0.48));
      const delay = firstImpact + row * impactGap;
      const piece = document.createElement("span");
      piece.className = "tornado-piece";
      piece.textContent = settings.players[owner].fighter;
      piece.dataset.player = String(owner);
      piece.style.left = `${source.x}px`;
      piece.style.top = `${source.y}px`;
      piece.style.width = `${rect.width}px`;
      piece.style.height = `${rect.height}px`;
      piece.style.fontSize = `${rect.width * 0.62}px`;
      piece.style.setProperty("--tornado-piece-start-x", `${source.x}px`);
      piece.style.setProperty("--tornado-piece-start-y", `${source.y}px`);
      piece.style.setProperty("--tornado-piece-orbit-one-x", `${source.x + direction * rect.width * 0.42}px`);
      piece.style.setProperty("--tornado-piece-orbit-one-y", `${source.y + rect.height * 0.28}px`);
      piece.style.setProperty("--tornado-piece-orbit-two-x", `${source.x - direction * rect.width * 0.5}px`);
      piece.style.setProperty("--tornado-piece-orbit-two-y", `${source.y + rect.height * 0.7}px`);
      piece.style.setProperty("--tornado-piece-target-x", `${targetX}px`);
      piece.style.setProperty("--tornado-piece-target-y", `${targetY}px`);
      const spin = direction * (720 + row * 180);
      piece.style.setProperty("--tornado-piece-spin-08", `${spin * 0.08}deg`);
      piece.style.setProperty("--tornado-piece-spin-36", `${spin * 0.36}deg`);
      piece.style.setProperty("--tornado-piece-spin-70", `${spin * 0.7}deg`);
      piece.style.setProperty("--tornado-piece-spin", `${spin}deg`);
      piece.style.setProperty("--tornado-piece-scale", fliesToSide ? "3" : row === 0 ? "5.2" : "5.8");
      piece.style.setProperty("--tornado-piece-delay", `${delay}ms`);
      piece.style.setProperty("--tornado-piece-duration", `${pieceDuration}ms`);
      piece.addEventListener("animationstart", (event) => {
        if (!event.animationName.startsWith("tornado-piece-")) return;
        cellElement.textContent = "";
        cellElement.dataset.owner = "";
        cellElement.classList.remove("is-filled");
        piece.classList.add("has-taken-flight");
      }, { once: true });
      animationLayer.append(piece);
      cellElement.classList.add("is-tornado-source");
      cellElement.style.setProperty("--tornado-hit-delay", `${delay}ms`);
      pieces.push({ piece, cellElement, delay });
    });

    document.querySelector("[data-status-kicker]").textContent = `Column ${column + 1} selected`;
    document.querySelector("[data-status]").innerHTML = `<span>🌪️</span> ${escapeHtml(settings.players[playerIndex].name)} unleashes the Tornado!`;
    stopWind = sounds.playTornado?.(duration) ?? stopWind;
    navigator.vibrate?.([22, 30, 22, 45, 65]);

    await waitForPaint();
    void animationLayer.offsetWidth;
    tornado.classList.add("is-sweeping");
    pieces.forEach(({ piece, cellElement }) => {
      piece.classList.add("is-flying");
      cellElement.classList.add("is-being-swept");
    });

    const animations = [
      waitForCssAnimation(tornado, "tornado-sweep", duration + 500),
      ...pieces.map(({ piece, delay }) => waitForCssAnimation(
        piece,
        reducedMotion ? "tornado-piece-reduced" : "tornado-piece-flight",
        delay + pieceDuration + 500,
      )),
    ].filter(Boolean);
    if (animations.length) await Promise.all(animations);
  } catch (error) {
    console.error("Tornado animation failed; restoring game controls.", error);
  } finally {
    stopWind();
    pieces.forEach(({ cellElement }) => {
      cellElement.classList.remove("is-tornado-source", "is-being-swept");
      cellElement.style.removeProperty("--tornado-hit-delay");
    });
    animationLayer?.remove();
    boardElement.classList.remove("is-tornado-active");
    boardElement.removeAttribute("aria-busy");
    powerAnimationActive = false;
    render();
  }
}

function sourceRectLift(boardRect) {
  return Math.max(18, boardRect.width * 0.065);
}

function chooseFighter(playerIndex, fighter) {
  const otherPlayer = 1 - playerIndex;
  if (draftFighters[otherPlayer] === fighter) {
    draftFighters[otherPlayer] = draftFighters[playerIndex];
  }
  draftFighters[playerIndex] = fighter;
  renderFighterOptions();
}

function renderFighterOptions() {
  [0, 1].forEach((playerIndex) => {
    const holder = document.querySelector(`[data-fighter-options="${playerIndex}"]`);
    holder.replaceChildren(
      ...FIGHTERS.map((fighter) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "fighter-option";
        button.textContent = fighter.icon;
        button.title = fighter.name;
        button.setAttribute("aria-label", fighter.name);
        button.setAttribute("aria-pressed", String(draftFighters[playerIndex] === fighter.icon));
        button.classList.toggle("is-selected", draftFighters[playerIndex] === fighter.icon);
        button.addEventListener("click", () => chooseFighter(playerIndex, fighter.icon));
        return button;
      }),
    );
  });
}

function openPlayerDialog(fromSetupPrompt = false) {
  if (powerAnimationActive) return;
  if (fromSetupPrompt) hideSetupPrompt();
  const wasChoosingTornadoColumn = tornadoTargetingPlayer !== null;
  tornadoTargetingPlayer = null;
  setTornadoHoveredColumn();
  if (wasChoosingTornadoColumn) render();
  draftFighters = settings.players.map((player) => player.fighter);
  renderFighterOptions();
  dialog.returnValue = "";
  dialog.dataset.setupFlow = String(fromSetupPrompt);
  dialog.showModal();
}

function savePlayers() {
  clearStatusAnnouncement();
  tornadoTargetingPlayer = null;
  settings.players = settings.players.map((player, index) => {
    const value = document.querySelector(`[data-name-input="${index}"]`).value.trim();
    return { ...player, name: value || `Player ${index + 1}`, fighter: draftFighters[index] };
  });
  settings.fightersConfigured = true;
  hideSetupPrompt();
  saveSettings();
  round = createRound(startingPlayer);
  render();
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  })[character]);
}

cells.forEach((cell) => {
  cell.addEventListener("pointerenter", () => {
    if (tornadoTargetingPlayer !== null) setTornadoHoveredColumn(Number(cell.dataset.cell) % 4);
  });
  cell.addEventListener("focus", () => {
    if (tornadoTargetingPlayer !== null) setTornadoHoveredColumn(Number(cell.dataset.cell) % 4);
  });
  cell.addEventListener("click", () => {
    if (powerAnimationActive) return;
    if (tornadoTargetingPlayer !== null) {
      launchTornado(tornadoTargetingPlayer, Number(cell.dataset.cell) % 4);
      return;
    }
    const previousRound = round;
    const movingPlayer = round.currentPlayer;
    const nextRound = playMove(round, Number(cell.dataset.cell));
    if (nextRound !== previousRound) {
      const shouldAnimatePickup = Boolean(nextRound.lastPickup && typeof cell.animate === "function");
      powerAnimationActive = shouldAnimatePickup;
      round = nextRound;
      sounds.playMove(movingPlayer);
      if (round.winner !== null) {
        settings.players[round.winner].score += 1;
        saveSettings();
        sounds.playWin(round.winner);
      }
      render();
      showClaimEffect(cell, movingPlayer);
      if (round.lastPickup) {
        if (shouldAnimatePickup) boardElement.setAttribute("aria-busy", "true");
        showPowerUpPickup(round.lastPickup);
      }
    }
  });
});

document.querySelector("[data-new-round]").addEventListener("click", startNewRound);
drawNextButton.addEventListener("click", startNewRound);
victoryNewGameButton.addEventListener("click", startNewRound);
document.querySelector("[data-edit-players]").addEventListener("click", () => openPlayerDialog());
setupFightersButton.addEventListener("click", () => openPlayerDialog(true));
document.querySelectorAll("[data-bullet-power]").forEach((button) => {
  button.addEventListener("click", () => launchRandomBullet(Number(button.dataset.bulletPower)));
});
document.querySelectorAll("[data-jumble-power]").forEach((button) => {
  button.addEventListener("click", () => launchJumble(Number(button.dataset.jumblePower)));
});
document.querySelectorAll("[data-tornado-power]").forEach((button) => {
  button.addEventListener("click", () => toggleTornadoTargeting(Number(button.dataset.tornadoPower)));
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || tornadoTargetingPlayer === null || powerAnimationActive) return;
  tornadoTargetingPlayer = null;
  setTornadoHoveredColumn();
  render();
});
document.querySelector("[data-sound-toggle]").addEventListener("click", () => {
  settings.soundEnabled = !settings.soundEnabled;
  saveSettings();
  updateSoundButton();
  if (settings.soundEnabled) sounds.playMove(0);
});
document.querySelector("[data-reset-scores]").addEventListener("click", () => {
  settings.players.forEach((player) => { player.score = 0; });
  saveSettings();
  renderPlayers();
});
dialog.addEventListener("close", () => {
  const wasSetupFlow = dialog.dataset.setupFlow === "true";
  if (dialog.returnValue === "save") {
    savePlayers();
  } else if (wasSetupFlow && !settings.fightersConfigured) {
    showSetupPrompt();
  }
  dialog.dataset.setupFlow = "false";
});

applyNeonArena();
updateSoundButton();
renderFighterOptions();
render();
if (!settings.fightersConfigured) showSetupPrompt();
window.addEventListener("resize", () => {
  if (round.winningLine.length) renderWinConnection();
  if (round.winner !== null) fitVictoryName();
});
