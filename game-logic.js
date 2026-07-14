export const BOARD_SIZE = 4;
export const RANDOM_BULLET_COUNT = 3;
export const JUMBLE_COUNT = 1;
export const TORNADO_COUNT = 1;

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

function randomIndex(length, random) {
  return Math.min(length - 1, Math.max(0, Math.floor(random() * length)));
}

export function chooseRandomCells(count = RANDOM_BULLET_COUNT, random = Math.random) {
  const available = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => index);
  const selected = [];
  const targetCount = Math.min(count, available.length);

  while (selected.length < targetCount) {
    const poolIndex = randomIndex(available.length, random);
    selected.push(available.splice(poolIndex, 1)[0]);
  }

  return selected;
}

export function createRound(startingPlayer = 0, random = Math.random) {
  const powerUpCells = chooseRandomCells(RANDOM_BULLET_COUNT + JUMBLE_COUNT + TORNADO_COUNT, random);
  const jumbleStart = RANDOM_BULLET_COUNT;
  const tornadoStart = jumbleStart + JUMBLE_COUNT;
  return {
    board: Array(BOARD_SIZE * BOARD_SIZE).fill(null),
    currentPlayer: startingPlayer,
    bulletCells: powerUpCells.slice(0, RANDOM_BULLET_COUNT),
    jumbleCells: powerUpCells.slice(jumbleStart, tornadoStart),
    tornadoCells: powerUpCells.slice(tornadoStart),
    bullets: [0, 0],
    jumbles: [0, 0],
    tornadoes: [0, 0],
    lastPickup: null,
    lastBullet: null,
    lastJumble: null,
    lastTornado: null,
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

export function findWinningLines(board, player) {
  return WINNING_LINES.filter((line) => line.every((index) => board[index] === player));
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
  const collectedBullet = round.bulletCells.includes(cellIndex);
  const collectedJumble = round.jumbleCells.includes(cellIndex);
  const collectedTornado = round.tornadoCells.includes(cellIndex);
  const bulletCells = collectedBullet
    ? round.bulletCells.filter((index) => index !== cellIndex)
    : round.bulletCells;
  const jumbleCells = collectedJumble
    ? round.jumbleCells.filter((index) => index !== cellIndex)
    : round.jumbleCells;
  const tornadoCells = collectedTornado
    ? round.tornadoCells.filter((index) => index !== cellIndex)
    : round.tornadoCells;
  const bullets = [...round.bullets];
  const jumbles = [...round.jumbles];
  const tornadoes = [...round.tornadoes];
  if (collectedBullet) bullets[round.currentPlayer] += 1;
  if (collectedJumble) jumbles[round.currentPlayer] += 1;
  if (collectedTornado) tornadoes[round.currentPlayer] += 1;
  const nextRound = {
    ...round,
    board,
    bulletCells,
    jumbleCells,
    tornadoCells,
    bullets,
    jumbles,
    tornadoes,
    lastPickup: collectedBullet || collectedJumble || collectedTornado
      ? {
          player: round.currentPlayer,
          cell: cellIndex,
          type: collectedTornado ? "tornado" : collectedJumble ? "jumble" : "bullet",
        }
      : null,
    lastBullet: null,
    lastJumble: null,
    lastTornado: null,
  };
  const winningLine = findWinningLine(board);

  if (winningLine) {
    return {
      ...nextRound,
      winner: round.currentPlayer,
      winningLine,
      isOver: true,
    };
  }

  const isDraw = board.every((cell) => cell !== null);
  return {
    ...nextRound,
    currentPlayer: isDraw ? round.currentPlayer : 1 - round.currentPlayer,
    isDraw,
    isOver: isDraw,
  };
}

export function fireRandomBullet(round, random = Math.random) {
  if (round.isOver || round.bullets[round.currentPlayer] <= 0) return round;

  const targetCell = randomIndex(round.board.length, random);
  const board = [...round.board];
  const removedPlayer = board[targetCell];
  board[targetCell] = null;
  const bullets = [...round.bullets];
  bullets[round.currentPlayer] -= 1;

  return {
    ...round,
    board,
    bullets,
    lastPickup: null,
    lastJumble: null,
    lastTornado: null,
    lastBullet: {
      player: round.currentPlayer,
      cell: targetCell,
      removedPlayer,
    },
  };
}

export function activateJumble(round, random = Math.random) {
  if (round.isOver || round.jumbles[round.currentPlayer] <= 0) return round;

  const pieces = round.board
    .map((owner, from) => ({ owner, from }))
    .filter(({ owner }) => owner !== null);
  const destinations = chooseRandomCells(pieces.length, random);
  const board = Array(round.board.length).fill(null);
  const moves = pieces.map((piece, index) => ({ ...piece, to: destinations[index] }));
  moves.forEach(({ owner, to }) => { board[to] = owner; });

  const jumbles = [...round.jumbles];
  jumbles[round.currentPlayer] -= 1;
  const winningLines = [findWinningLines(board, 0), findWinningLines(board, 1)];
  const bothPlayersWin = winningLines.every((lines) => lines.length > 0);
  const winner = bothPlayersWin
    ? 1 - round.currentPlayer
    : winningLines.findIndex((lines) => lines.length > 0);

  return {
    ...round,
    board,
    jumbles,
    lastPickup: null,
    lastBullet: null,
    lastTornado: null,
    lastJumble: {
      player: round.currentPlayer,
      moves,
      bothPlayersWin,
    },
    winner: winner === -1 ? null : winner,
    winningLine: winner === -1 ? [] : winningLines[winner][0],
    isOver: winner !== -1,
  };
}

export function activateTornado(round, column) {
  if (
    round.isOver
    || round.tornadoes[round.currentPlayer] <= 0
    || !Number.isInteger(column)
    || column < 0
    || column >= BOARD_SIZE
  ) {
    return round;
  }

  const board = [...round.board];
  const removed = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    const cell = row * BOARD_SIZE + column;
    const owner = board[cell];
    if (owner !== null) removed.push({ cell, owner });
    board[cell] = null;
  }

  const tornadoes = [...round.tornadoes];
  tornadoes[round.currentPlayer] -= 1;

  return {
    ...round,
    board,
    tornadoes,
    lastPickup: null,
    lastBullet: null,
    lastJumble: null,
    lastTornado: {
      player: round.currentPlayer,
      column,
      removed,
    },
  };
}
