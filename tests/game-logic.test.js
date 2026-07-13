import assert from "node:assert/strict";
import test from "node:test";

import {
  RANDOM_BULLET_COUNT,
  WINNING_LINES,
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
  assert.deepEqual(round.bullets, [0, 0]);
});

test("hides three power-ups in unique random cells", () => {
  assert.deepEqual(chooseRandomCells(3, () => 0), [0, 1, 2]);
  const cells = chooseRandomCells(3, () => 0.999999);
  assert.equal(new Set(cells).size, 3);
  assert.ok(cells.every((cell) => cell >= 0 && cell < 16));
});

test("awards and removes a hidden Random Bullet when its cell is claimed", () => {
  const round = createRound(0, () => 0);
  const result = playMove(round, 1);
  assert.deepEqual(result.bullets, [1, 0]);
  assert.deepEqual(result.bulletCells, [0, 2]);
  assert.deepEqual(result.lastPickup, { player: 0, cell: 1 });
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
