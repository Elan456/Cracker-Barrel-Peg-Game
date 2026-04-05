# Cracker Barrel Peg Game Simulation

A playable browser version of the classic 15-hole triangle peg game.
I made this because I was struggling to find a way to win the game with the
starting hole in the middle. 

Play now: https://elan456.github.io/Cracker-Barrel-Peg-Game/

## Features

- Triangle board with 5 holes per side (15 total).
- Choose any starting empty hole before a game begins.
- Click-to-move gameplay:
  - Click a peg, then click a highlighted destination to jump.
  - The jumped peg is removed automatically.
- `Help Mode (DFS)`:
  - Runs depth-first search from the current board state.
  - Shows an optimal path toward the best reachable finish.
  - Draws an arrow for the recommended next move and can auto-play it.
- Undo and restart controls.

## Run Locally

Because this is a static site, you can open `index.html` directly in a browser.

If you prefer a local server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## File Overview

- `index.html`: page structure and controls.
- `styles.css`: responsive board and UI styling.
- `script.js`: peg game rules, state updates, and DFS help solver.
