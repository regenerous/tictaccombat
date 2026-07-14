import assert from "node:assert/strict";
import test from "node:test";

import {
  JUMBLE_COUNT,
  RANDOM_BULLET_COUNT,
  TORNADO_COUNT,
  WINNING_LINES,
  activateJumble,
  activateTornado,
  chooseRandomCells,
  createRound,
  findWinningLine,
  fireRandomBullet,
  playMove,
} from "../game-logic.js";

test("creates an empty 4 by 4 round", () => {
  const round = createRound(1);
  assert.equal(round.board.length, 16);
  assert.ok(round.board.every((cell) => cell === null));
  assert.equal(round.currentPlayer, 1);
  assert.equal(round.isOver, false);
  assert.equal(round.bulletCells.length, RANDOM_BULLET_COUNT);
  assert.equal(round.jumbleCells.length, JUMBLE_COUNT);
  assert.equal(round.tornadoCells.length, TORNADO_COUNT);
  assert.equal(
    new Set([...round.bulletCells, ...round.jumbleCells, ...round.tornadoCells]).size,
    RANDOM_BULLET_COUNT + JUMBLE_COUNT + TORNADO_COUNT,
  );
  assert.deepEqual(round.bullets, [0, 0]);
  assert.deepEqual(round.jumbles, [0, 0]);
  assert.deepEqual(round.tornadoes, [0, 0]);
});

test("hides three power-ups in unique random cells", () => {
  assert.deepEqual(chooseRandomCells(3, () => 0), [0, 1, 2]);
  const cells = chooseRandomCells(3, () => 0.999999);
  assert.equal(new Set(cells).size, 3);
  assert.ok(cells.every((cell) => cell >= 0 && cell < 16));
});

test("chooses every requested random destination even after the available pool shrinks", () => {
  for (let count = 0; count <= 20; count += 1) {
    const cells = chooseRandomCells(count, () => 0);
    assert.equal(cells.length, Math.min(count, 16), `wrong destination count for ${count} requested cells`);
    assert.equal(new Set(cells).size, cells.length);
    assert.ok(cells.every((cell) => Number.isInteger(cell) && cell >= 0 && cell < 16));
  }
});

test("awards and removes a hidden Random Bullet when its cell is claimed", () => {
  const round = createRound(0, () => 0);
  const result = playMove(round, 1);
  assert.deepEqual(result.bullets, [1, 0]);
  assert.deepEqual(result.bulletCells, [0, 2]);
  assert.deepEqual(result.lastPickup, { player: 0, cell: 1, type: "bullet" });
});

test("hides exactly one Jumble away from the Random Bullets and awards it on selection", () => {
  const round = createRound(0, () => 0);
  assert.deepEqual(round.bulletCells, [0, 1, 2]);
  assert.deepEqual(round.jumbleCells, [3]);

  const result = playMove(round, 3);
  assert.deepEqual(result.jumbles, [1, 0]);
  assert.deepEqual(result.jumbleCells, []);
  assert.deepEqual(result.lastPickup, { player: 0, cell: 3, type: "jumble" });
});

test("hides exactly one Tornado away from every other power-up and awards it once", () => {
  const round = createRound(0, () => 0);
  assert.deepEqual(round.bulletCells, [0, 1, 2]);
  assert.deepEqual(round.jumbleCells, [3]);
  assert.deepEqual(round.tornadoCells, [4]);

  const result = playMove(round, 4);
  assert.deepEqual(result.tornadoes, [1, 0]);
  assert.deepEqual(result.tornadoCells, []);
  assert.deepEqual(result.lastPickup, { player: 0, cell: 4, type: "tornado" });
});

test("alternates players after valid moves", () => {
  const first = playMove(createRound(), 5);
  const second = playMove(first, 6);
  assert.equal(first.board[5], 0);
  assert.equal(first.currentPlayer, 1);
  assert.equal(second.board[6], 1);
  assert.equal(second.currentPlayer, 0);
});

test("detects all horizontal, vertical, and diagonal winning lines", () => {
  for (const line of WINNING_LINES) {
    const board = Array(16).fill(null);
    line.forEach((index) => { board[index] = 1; });
    assert.deepEqual(findWinningLine(board), line);
  }
});

test("ends the round and records the winning cells", () => {
  const moves = [0, 4, 1, 5, 2, 6, 3];
  const result = moves.reduce((round, move) => playMove(round, move), createRound());
  assert.equal(result.winner, 0);
  assert.equal(result.isOver, true);
  assert.deepEqual(result.winningLine, [0, 1, 2, 3]);
});

test("rejects occupied, out-of-range, and post-game moves", () => {
  const initial = createRound();
  const moved = playMove(initial, 0);
  assert.equal(playMove(moved, 0), moved);
  assert.equal(playMove(moved, -1), moved);
  assert.equal(playMove(moved, 16), moved);
  assert.equal(playMove(moved, 2.5), moved);

  const won = [0, 4, 1, 5, 2, 6, 3].reduce((round, move) => playMove(round, move), initial);
  assert.equal(playMove(won, 7), won);
});

test("recognizes a full board with no winner as a draw", () => {
  const moves = [0, 2, 1, 3, 6, 4, 7, 5, 8, 10, 9, 11, 14, 12, 15, 13];
  const result = moves.reduce((round, move) => playMove(round, move), createRound());
  assert.equal(result.winner, null);
  assert.equal(result.isDraw, true);
  assert.equal(result.isOver, true);
});

test("Random Bullet can clear an own, enemy, or empty square without ending the turn", () => {
  for (const { cell, occupant } of [
    { cell: 0, occupant: 0 },
    { cell: 5, occupant: 1 },
    { cell: 15, occupant: null },
  ]) {
    const round = createRound(0, () => 0);
    round.board[cell] = occupant;
    round.bullets = [1, 0];
    const result = fireRandomBullet(round, () => (cell + 0.01) / 16);
    assert.equal(result.board[cell], null);
    assert.deepEqual(result.bullets, [0, 0]);
    assert.equal(result.currentPlayer, 0);
    assert.equal(result.isOver, false);
    assert.deepEqual(result.lastBullet, { player: 0, cell, removedPlayer: occupant });
    assert.deepEqual(result.bulletCells, round.bulletCells);
  }
});

test("cannot fire without inventory or after a round ends", () => {
  const round = createRound();
  assert.equal(fireRandomBullet(round), round);
  const ended = { ...round, bullets: [1, 0], isOver: true };
  assert.equal(fireRandomBullet(ended), ended);
});

function randomForDestinations(destinations) {
  const available = Array.from({ length: 16 }, (_, index) => index);
  const values = destinations.map((destination) => {
    const poolIndex = available.indexOf(destination);
    available.splice(poolIndex, 1);
    return (poolIndex + 0.01) / (available.length + 1);
  });
  let index = 0;
  return () => values[index++];
}

test("Jumble moves every piece to random board destinations and preserves the turn", () => {
  const round = createRound(0, () => 0);
  round.board = [0, 1, null, null, 0, null, 1, null, null, null, null, null, null, null, null, null];
  round.jumbles = [1, 0];
  const result = activateJumble(round, randomForDestinations([15, 14, 13, 12]));

  assert.deepEqual(result.board.slice(12), [1, 0, 1, 0]);
  assert.equal(result.board.filter((cell) => cell !== null).length, 4);
  assert.equal(result.currentPlayer, 0);
  assert.deepEqual(result.jumbles, [0, 0]);
  assert.deepEqual(result.lastJumble.moves.map(({ from, to }) => [from, to]), [[0, 15], [1, 14], [4, 13], [6, 12]]);
});

test("Jumble preserves and animates every piece on crowded boards", () => {
  for (const pieceCount of [9, 12, 16]) {
    const round = createRound(0, () => 0);
    round.board = Array.from({ length: 16 }, (_, index) => index < pieceCount ? index % 2 : null);
    round.jumbles = [1, 0];
    const result = activateJumble(round, () => 0);

    assert.equal(result.lastJumble.moves.length, pieceCount);
    assert.equal(result.board.filter((cell) => cell !== null).length, pieceCount);
    assert.equal(new Set(result.lastJumble.moves.map(({ to }) => to)).size, pieceCount);
    assert.ok(result.lastJumble.moves.every(({ to }) => Number.isInteger(to) && to >= 0 && to < 16));
  }
});

test("Jumble awards a created four to its owner", () => {
  const round = createRound(0, () => 0);
  round.board = [0, 0, 0, null, 0, null, null, null, null, null, null, null, null, null, null, null];
  round.jumbles = [1, 0];
  const result = activateJumble(round, randomForDestinations([0, 1, 2, 3]));

  assert.equal(result.winner, 0);
  assert.deepEqual(result.winningLine, [0, 1, 2, 3]);
  assert.equal(result.isOver, true);
});

test("when a Jumble creates four for both players, the non-activating player wins", () => {
  const round = createRound(0, () => 0);
  round.board = [0, 0, 0, 1, 0, 1, 1, 1, null, null, null, null, null, null, null, null];
  round.jumbles = [1, 0];
  const result = activateJumble(round, randomForDestinations([0, 1, 2, 4, 3, 5, 6, 7]));

  assert.equal(result.lastJumble.bothPlayersWin, true);
  assert.equal(result.winner, 1);
  assert.deepEqual(result.winningLine, [4, 5, 6, 7]);
  assert.equal(result.isOver, true);
});

test("cannot activate Jumble without inventory or after a round ends", () => {
  const round = createRound();
  assert.equal(activateJumble(round), round);
  const ended = { ...round, jumbles: [1, 0], isOver: true };
  assert.equal(activateJumble(ended), ended);
});

test("Tornado clears both players from a chosen column, is consumed, and preserves the turn", () => {
  const round = createRound(1, () => 0);
  round.board = [
    null, 0, null, null,
    null, 1, null, null,
    null, null, null, null,
    null, 0, null, null,
  ];
  round.tornadoes = [0, 1];

  const result = activateTornado(round, 1);
  assert.ok([1, 5, 9, 13].every((cell) => result.board[cell] === null));
  assert.deepEqual(result.lastTornado, {
    player: 1,
    column: 1,
    removed: [
      { cell: 1, owner: 0 },
      { cell: 5, owner: 1 },
      { cell: 13, owner: 0 },
    ],
  });
  assert.deepEqual(result.tornadoes, [0, 0]);
  assert.equal(result.currentPlayer, 1);
  assert.equal(result.isOver, false);
});

test("Tornado cannot be reused, targeted outside the board, or activated after the round", () => {
  const round = createRound(0, () => 0);
  assert.equal(activateTornado(round, 0), round);

  const stocked = { ...round, tornadoes: [1, 0] };
  assert.equal(activateTornado(stocked, -1), stocked);
  assert.equal(activateTornado(stocked, 4), stocked);
  assert.equal(activateTornado(stocked, 1.5), stocked);

  const used = activateTornado(stocked, 0);
  assert.equal(activateTornado(used, 0), used);
  const ended = { ...stocked, isOver: true };
  assert.equal(activateTornado(ended, 0), ended);
});
