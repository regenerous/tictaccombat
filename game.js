import { createRound, playMove } from "./game-logic.js";
import { createSoundEngine } from "./theme-sounds.js";

const STORAGE_KEY = "tic-tac-combat-settings-v1";
const THEME_COLORS = { neon: "#080b21", cozy: "#6f3f20", arcade: "#06030f" };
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
    if (!saved || !["neon", "cozy", "arcade"].includes(saved.theme)) return structuredClone(defaults);
    return {
      theme: saved.theme,
      soundEnabled: saved.soundEnabled !== false,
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

const cells = [...document.querySelectorAll("[data-cell]")];
const dialog = document.querySelector("[data-fighter-dialog]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const boardElement = document.querySelector("[data-board]");
const winConnection = document.querySelector("[data-win-connection]");
const winLines = [document.querySelector("[data-win-line-glow]"), document.querySelector("[data-win-line]")];
const winNodes = [...document.querySelectorAll("[data-win-nodes] circle")];
const sounds = createSoundEngine({
  getTheme: () => settings.theme,
  isEnabled: () => settings.soundEnabled,
});

function saveSettings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function applyTheme(theme) {
  settings.theme = theme;
  document.body.dataset.theme = theme;
  themeColor.content = THEME_COLORS[theme];
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const selected = button.dataset.themeChoice === theme;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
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
    document.querySelector(`[data-turn-badge="${index}"]`).hidden = !isTurn;
  });
}

function renderStatus() {
  const status = document.querySelector("[data-status]");
  const kicker = document.querySelector("[data-status-kicker]");

  if (round.winner !== null) {
    const winner = settings.players[round.winner];
    kicker.textContent = "Four in a row!";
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
  cells.forEach((cell, index) => {
    const owner = round.board[index];
    const isWinning = round.winningLine.includes(index);
    cell.textContent = owner === null ? "" : settings.players[owner].fighter;
    cell.dataset.owner = owner === null ? "" : String(owner);
    cell.classList.toggle("is-filled", owner !== null);
    cell.classList.toggle("is-winning", isWinning);
    cell.disabled = round.isOver || owner !== null;
    cell.setAttribute(
      "aria-label",
      owner === null
        ? `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}, empty`
        : `Row ${Math.floor(index / 4) + 1}, column ${(index % 4) + 1}, ${settings.players[owner].name}`,
    );
  });
  renderWinConnection();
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
}

function startNewRound() {
  startingPlayer = 1 - startingPlayer;
  round = createRound(startingPlayer);
  render();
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

function openPlayerDialog() {
  draftFighters = settings.players.map((player) => player.fighter);
  renderFighterOptions();
  dialog.showModal();
}

function savePlayers() {
  settings.players = settings.players.map((player, index) => {
    const value = document.querySelector(`[data-name-input="${index}"]`).value.trim();
    return { ...player, name: value || `Player ${index + 1}`, fighter: draftFighters[index] };
  });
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
  cell.addEventListener("click", () => {
    const previousRound = round;
    const movingPlayer = round.currentPlayer;
    round = playMove(round, Number(cell.dataset.cell));
    if (round !== previousRound) {
      sounds.playMove(movingPlayer);
      if (round.winner !== null) {
        settings.players[round.winner].score += 1;
        saveSettings();
        sounds.playWin(round.winner);
      }
      render();
      showClaimEffect(cell, movingPlayer);
    }
  });
});

document.querySelectorAll("[data-theme-choice]").forEach((button) => {
  button.addEventListener("click", () => applyTheme(button.dataset.themeChoice));
});

document.querySelector("[data-new-round]").addEventListener("click", startNewRound);
document.querySelector("[data-edit-players]").addEventListener("click", openPlayerDialog);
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
  if (dialog.returnValue === "save") savePlayers();
});

applyTheme(settings.theme);
updateSoundButton();
renderFighterOptions();
render();
window.addEventListener("resize", () => {
  if (round.winningLine.length) renderWinConnection();
});
