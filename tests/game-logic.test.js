import assert from "node:assert/strict";
import test from "node:test";

import { WINNING_LINES, createRound, findWinningLine, playMove } from "../game-logic.js";

test("creates an empty 4 by 4 round", () => {
  const round = createRound(1);
  assert.equal(round.board.length, 16);
  assert.ok(round.board.every((cell) => cell === null));
  assert.equal(round.currentPlayer, 1);
  assert.equal(round.isOver, false);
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
