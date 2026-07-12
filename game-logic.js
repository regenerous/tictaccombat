export const BOARD_SIZE = 4;

export const WINNING_LINES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
  [12, 13, 14, 15],
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  [0, 5, 10, 15],
  [3, 6, 9, 12],
];

export function createRound(startingPlayer = 0) {
  return {
    board: Array(BOARD_SIZE * BOARD_SIZE).fill(null),
    currentPlayer: startingPlayer,
    winner: null,
    winningLine: [],
    isDraw: false,
    isOver: false,
  };
}

export function findWinningLine(board) {
  return (
    WINNING_LINES.find((line) => {
      const first = board[line[0]];
      return first !== null && line.every((index) => board[index] === first);
    }) ?? null
  );
}

export function playMove(round, cellIndex) {
  if (
    round.isOver ||
    !Number.isInteger(cellIndex) ||
    cellIndex < 0 ||
    cellIndex >= round.board.length ||
    round.board[cellIndex] !== null
  ) {
    return round;
  }

  const board = [...round.board];
  board[cellIndex] = round.currentPlayer;
  const winningLine = findWinningLine(board);

  if (winningLine) {
    return {
      ...round,
      board,
      winner: round.currentPlayer,
      winningLine,
      isOver: true,
    };
  }

  const isDraw = board.every((cell) => cell !== null);
  return {
    ...round,
    board,
    currentPlayer: isDraw ? round.currentPlayer : 1 - round.currentPlayer,
    isDraw,
    isOver: isDraw,
  };
}
