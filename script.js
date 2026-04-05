const BOARD_SIDE = 5;
const SVG_NS = "http://www.w3.org/2000/svg";
const DIRECTIONS = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, -1],
];
const PEG_COLORS = ["blue", "blue", "blue", "blue", "orange", "yellow", "yellow", "yellow", "yellow", "white", "white", "white", "white", "white"];

const boardEl = document.getElementById("board");
const startHoleSelectEl = document.getElementById("start-hole-select");
const newGameBtn = document.getElementById("new-game");
const restartBtn = document.getElementById("restart-game");
const undoBtn = document.getElementById("undo-move");
const playHintBtn = document.getElementById("play-hint");
const helpModeEl = document.getElementById("help-mode");
const statusTextEl = document.getElementById("status-text");
const resultTextEl = document.getElementById("result-text");
const helpSummaryEl = document.getElementById("help-summary");
const helpPathEl = document.getElementById("help-path");

const holes = [];
const holeIndexByCoord = new Map();
let currentId = 0;

for (let row = 0; row < BOARD_SIDE; row += 1) {
  const y = 14 + row * 18;
  const rowWidth = row * 18;
  const startX = 50 - rowWidth / 2;

  for (let col = 0; col <= row; col += 1) {
    const x = startX + col * 18;
    const label = `${String.fromCharCode(65 + row)}${col + 1}`;
    holes.push({ id: currentId, row, col, x, y, label });
    holeIndexByCoord.set(`${row},${col}`, currentId);
    currentId += 1;
  }
}

const TOTAL_HOLES = holes.length;
const ALL_FILLED_STATE = (1 << TOTAL_HOLES) - 1;
const allMoves = buildAllMoves();

const game = {
  state: 0,
  initialState: 0,
  pegColors: [],
  initialPegColors: [],
  history: [],
  selectedHole: null,
  recommendedMove: null,
};

const dfsMemo = new Map();

function buildAllMoves() {
  const moves = [];

  for (const hole of holes) {
    for (const [dRow, dCol] of DIRECTIONS) {
      const overRow = hole.row + dRow;
      const overCol = hole.col + dCol;
      const toRow = hole.row + 2 * dRow;
      const toCol = hole.col + 2 * dCol;

      if (!isValidCoord(overRow, overCol) || !isValidCoord(toRow, toCol)) {
        continue;
      }

      moves.push({
        from: hole.id,
        over: holeIndexByCoord.get(`${overRow},${overCol}`),
        to: holeIndexByCoord.get(`${toRow},${toCol}`),
      });
    }
  }

  return moves;
}

function isValidCoord(row, col) {
  return row >= 0 && row < BOARD_SIDE && col >= 0 && col <= row;
}

function hasPeg(state, holeId) {
  return ((state >>> holeId) & 1) === 1;
}

function countPegs(state) {
  let value = state;
  let count = 0;

  while (value !== 0) {
    count += value & 1;
    value >>>= 1;
  }

  return count;
}

function getLegalMoves(state) {
  return allMoves.filter((move) => hasPeg(state, move.from) && hasPeg(state, move.over) && !hasPeg(state, move.to));
}

function getLegalMovesFrom(state, fromHoleId) {
  return allMoves.filter(
    (move) => move.from === fromHoleId && hasPeg(state, move.from) && hasPeg(state, move.over) && !hasPeg(state, move.to),
  );
}

function applyMoveToState(state, move) {
  let nextState = state;
  nextState &= ~(1 << move.from);
  nextState &= ~(1 << move.over);
  nextState |= 1 << move.to;
  return nextState;
}

function dfsBestResult(state) {
  if (dfsMemo.has(state)) {
    return dfsMemo.get(state);
  }

  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) {
    const terminal = { minPegs: countPegs(state), path: [] };
    dfsMemo.set(state, terminal);
    return terminal;
  }

  let best = null;

  for (const move of legalMoves) {
    const nextState = applyMoveToState(state, move);
    const child = dfsBestResult(nextState);
    const candidate = {
      minPegs: child.minPegs,
      path: [move, ...child.path],
    };

    if (!best || candidate.minPegs < best.minPegs || (candidate.minPegs === best.minPegs && candidate.path.length < best.path.length)) {
      best = candidate;
    }
  }

  dfsMemo.set(state, best);
  return best;
}

function holeLabel(id) {
  return holes[id].label;
}

function formatMove(move) {
  return `${holeLabel(move.from)} -> ${holeLabel(move.to)} (jump ${holeLabel(move.over)})`;
}

function buildInitialPegColors(emptyHole) {
  const colors = new Array(TOTAL_HOLES).fill(null);
  let colorIndex = 0;

  for (let holeId = 0; holeId < TOTAL_HOLES; holeId += 1) {
    if (holeId === emptyHole) {
      continue;
    }
    colors[holeId] = PEG_COLORS[colorIndex];
    colorIndex += 1;
  }

  return colors;
}

function applyMoveToColors(pegColors, move) {
  const nextColors = pegColors.slice();
  nextColors[move.to] = nextColors[move.from];
  nextColors[move.from] = null;
  nextColors[move.over] = null;
  return nextColors;
}

function startNewGame() {
  const emptyHole = Number(startHoleSelectEl.value);
  game.initialState = ALL_FILLED_STATE & ~(1 << emptyHole);
  game.initialPegColors = buildInitialPegColors(emptyHole);
  game.state = game.initialState;
  game.pegColors = game.initialPegColors.slice();
  game.history = [];
  game.selectedHole = null;
  render();
}

function restartGame() {
  game.state = game.initialState;
  game.pegColors = game.initialPegColors.slice();
  game.history = [];
  game.selectedHole = null;
  render();
}

function undoMove() {
  if (game.history.length === 0) {
    return;
  }

  const previous = game.history.pop();
  game.state = previous.state;
  game.pegColors = previous.pegColors;
  game.selectedHole = null;
  render();
}

function makeMove(move) {
  game.history.push({
    state: game.state,
    pegColors: game.pegColors.slice(),
  });
  game.state = applyMoveToState(game.state, move);
  game.pegColors = applyMoveToColors(game.pegColors, move);
  game.selectedHole = null;
  render();
}

function onHoleClick(holeId) {
  const legalMoves = getLegalMoves(game.state);
  if (legalMoves.length === 0) {
    return;
  }

  const occupied = hasPeg(game.state, holeId);

  if (game.selectedHole === null) {
    if (occupied && getLegalMovesFrom(game.state, holeId).length > 0) {
      game.selectedHole = holeId;
      render();
    }
    return;
  }

  if (game.selectedHole === holeId) {
    game.selectedHole = null;
    render();
    return;
  }

  const selectedMoves = getLegalMovesFrom(game.state, game.selectedHole);
  const chosenMove = selectedMoves.find((move) => move.to === holeId);

  if (chosenMove) {
    makeMove(chosenMove);
    return;
  }

  if (occupied && getLegalMovesFrom(game.state, holeId).length > 0) {
    game.selectedHole = holeId;
    render();
    return;
  }

  game.selectedHole = null;
  render();
}

function updateHelpState() {
  game.recommendedMove = null;

  if (!helpModeEl.checked) {
    helpSummaryEl.textContent = "Enable Help Mode to run DFS and get optimal move guidance.";
    helpPathEl.replaceChildren();
    return;
  }

  const legalMoves = getLegalMoves(game.state);
  if (legalMoves.length === 0) {
    const pegs = countPegs(game.state);
    helpSummaryEl.textContent = pegs === 1 ? "Game complete: one peg remains." : `No legal moves left. Final peg count: ${pegs}.`;
    helpPathEl.replaceChildren();
    return;
  }

  const best = dfsBestResult(game.state);
  game.recommendedMove = best.path[0] || null;

  if (best.minPegs === 1) {
    helpSummaryEl.textContent = `DFS found a one-peg finish in ${best.path.length} moves. Next: ${formatMove(best.path[0])}.`;
  } else {
    helpSummaryEl.textContent = `No one-peg finish from here. Best possible finish: ${best.minPegs} pegs. Next best move: ${formatMove(best.path[0])}.`;
  }

  const fragment = document.createDocumentFragment();
  best.path.forEach((move) => {
    const item = document.createElement("li");
    item.textContent = formatMove(move);
    fragment.appendChild(item);
  });

  helpPathEl.replaceChildren(fragment);
}

function drawHelpArrow(layer, move, boardWidth, boardHeight, pegRadius) {
  const from = holes[move.from];
  const to = holes[move.to];
  const fromX = (from.x / 100) * boardWidth;
  const fromY = (from.y / 100) * boardHeight;
  const toX = (to.x / 100) * boardWidth;
  const toY = (to.y / 100) * boardHeight;

  const dx = toX - fromX;
  const dy = toY - fromY;
  const distance = Math.hypot(dx, dy);

  if (distance === 0) {
    return;
  }

  const ux = dx / distance;
  const uy = dy / distance;
  const px = -uy;
  const py = ux;
  const tipX = toX - ux * pegRadius;
  const tipY = toY - uy * pegRadius;
  const startX = fromX + ux * pegRadius;
  const startY = fromY + uy * pegRadius;
  const headLength = 12;
  const headWidth = 8;
  const baseX = tipX - ux * headLength;
  const baseY = tipY - uy * headLength;
  const lineEndX = baseX - ux * 1.5;
  const lineEndY = baseY - uy * 1.5;
  const leftX = baseX + px * (headWidth / 2);
  const leftY = baseY + py * (headWidth / 2);
  const rightX = baseX - px * (headWidth / 2);
  const rightY = baseY - py * (headWidth / 2);

  const line = document.createElementNS(SVG_NS, "line");
  line.setAttribute("x1", String(startX));
  line.setAttribute("y1", String(startY));
  line.setAttribute("x2", String(lineEndX));
  line.setAttribute("y2", String(lineEndY));
  line.setAttribute("class", "help-arrow-line");
  layer.appendChild(line);

  const head = document.createElementNS(SVG_NS, "polygon");
  head.setAttribute("points", `${tipX},${tipY} ${leftX},${leftY} ${rightX},${rightY}`);
  head.setAttribute("class", "help-arrow-head");
  layer.appendChild(head);
}

function renderBoard() {
  boardEl.innerHTML = "";

  const legalTargets = new Set();
  if (game.selectedHole !== null) {
    for (const move of getLegalMovesFrom(game.state, game.selectedHole)) {
      legalTargets.add(move.to);
    }
  }

  for (const hole of holes) {
    const occupied = hasPeg(game.state, hole.id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `hole ${occupied ? "peg" : "empty"}`;
    if (occupied && game.pegColors[hole.id]) {
      button.classList.add(`color-${game.pegColors[hole.id]}`);
    }
    button.style.left = `${hole.x}%`;
    button.style.top = `${hole.y}%`;
    const pegColor = game.pegColors[hole.id] || "unknown";
    const pegLabel = occupied ? `${pegColor} peg` : "empty";
    button.setAttribute("aria-label", `${hole.label}: ${pegLabel}`);

    if (game.selectedHole === hole.id) {
      button.classList.add("selected");
    }

    if (legalTargets.has(hole.id)) {
      button.classList.add("legal-target");
    }

    const holeLabelEl = document.createElement("small");
    holeLabelEl.textContent = hole.label;
    button.appendChild(holeLabelEl);

    button.addEventListener("click", () => onHoleClick(hole.id));
    boardEl.appendChild(button);
  }

  const arrowLayer = document.createElementNS(SVG_NS, "svg");
  arrowLayer.classList.add("help-arrows");
  arrowLayer.setAttribute("viewBox", `0 0 ${boardEl.clientWidth} ${boardEl.clientHeight}`);
  arrowLayer.setAttribute("aria-hidden", "true");
  boardEl.appendChild(arrowLayer);

  if (helpModeEl.checked && game.recommendedMove) {
    const sampleHole = boardEl.querySelector(".hole");
    const pegRadius = sampleHole ? parseFloat(window.getComputedStyle(sampleHole).width) / 2 : 26;
    drawHelpArrow(arrowLayer, game.recommendedMove, boardEl.clientWidth, boardEl.clientHeight, pegRadius);
  }
}

function renderStatus() {
  const pegs = countPegs(game.state);
  const legalMoves = getLegalMoves(game.state).length;
  statusTextEl.textContent = `Pegs left: ${pegs} | Moves made: ${game.history.length} | Legal moves: ${legalMoves}`;

  if (pegs === 1) {
    resultTextEl.textContent = "You won: one peg remains.";
  } else if (legalMoves === 0) {
    resultTextEl.textContent = `No more legal moves. You finished with ${pegs} pegs.`;
  } else {
    resultTextEl.textContent = "";
  }

  undoBtn.disabled = game.history.length === 0;
  playHintBtn.disabled = !helpModeEl.checked || !game.recommendedMove;
}

function render() {
  updateHelpState();
  renderBoard();
  renderStatus();
}

function buildStartingHoleOptions() {
  const fragment = document.createDocumentFragment();

  holes.forEach((hole) => {
    const option = document.createElement("option");
    option.value = String(hole.id);
    option.textContent = `${hole.label} (hole ${hole.id + 1})`;
    fragment.appendChild(option);
  });

  startHoleSelectEl.replaceChildren(fragment);
  startHoleSelectEl.value = "0";
}

newGameBtn.addEventListener("click", startNewGame);
restartBtn.addEventListener("click", restartGame);
undoBtn.addEventListener("click", undoMove);
helpModeEl.addEventListener("change", render);
playHintBtn.addEventListener("click", () => {
  if (!game.recommendedMove) {
    return;
  }
  makeMove(game.recommendedMove);
});

buildStartingHoleOptions();
startNewGame();
