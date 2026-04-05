# Cracker Barrel Peg Game Simulation

A playable browser version of the classic 15-hole triangle peg game.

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

## Deploy To GitHub Pages

1. Push this project to a GitHub repository.
2. In GitHub, open `Settings` -> `Pages`.
3. Under **Build and deployment**:
   - Set **Source** to `Deploy from a branch`.
   - Choose branch `main` (or your default branch).
   - Choose folder `/ (root)`.
4. Save, then wait for GitHub Pages to publish.
5. Your site will be available at:
   - `https://<your-username>.github.io/<repo-name>/`

## File Overview

- `index.html`: page structure and controls.
- `styles.css`: responsive board and UI styling.
- `script.js`: peg game rules, state updates, and DFS help solver.
