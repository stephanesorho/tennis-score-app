# Tennis Scoreboard

[![Tests](https://github.com/stephanesorho/tennis-score-app/actions/workflows/tests.yml/badge.svg)](https://github.com/stephanesorho/tennis-score-app/actions/workflows/tests.yml)

Keep the score of a tennis match point by point, on a phone, a tablet or a computer.

[Live app](https://tennis-score-app.onrender.com/) · [Portfolio](https://stephanesorho.github.io)

![The scoreboard on a computer and on a phone](docs/screenshots/final-design.webp)

## Screenshots

| Match on a phone | New match | Rules |
| --- | --- | --- |
| ![Match page on a phone](docs/screenshots/match-mobile.png) | ![New match form](docs/screenshots/new-match-mobile.png) | ![Rules page](docs/screenshots/rules-mobile.png) |

![List of matches](docs/screenshots/scores-desktop.png)

## What it does

- **Real tennis scoring.** Tap the point button of whoever won the rally. The app counts 0, 15, 30, 40, deuce and advantage, then games, sets (6 games with a 2-game lead), tiebreaks at 6–6 and the match (best of 3 or 5).
- **Who is serving.** Pick who serves first; a yellow ball then follows the server, game after game and through tiebreaks.
- **Undo.** Steps back exactly one point, even across a game or set.
- **Safe delete.** Deleting a match asks for confirmation first, then offers Undo for 5 seconds.
- **Full CRUD with MongoDB.** Matches are created, read, updated (player names, score) and deleted through a REST API, and survive reloads and device changes.
- **Any screen.** The layout adapts to phones, tablets and computers, with large buttons that are easy to tap.

## Stack

React 18 and React Router (built with Vite) · Node.js and Express · MongoDB (Atlas)

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/matches` | List matches |
| POST | `/api/matches` | Create a match `{ playerA, playerB, bestOf, firstServer }` |
| GET | `/api/matches/:id` | Read one match with its computed score |
| PATCH | `/api/matches/:id` | Rename players or change who served first |
| POST | `/api/matches/:id/points` | Add a point `{ winner: "A" \| "B" }` |
| DELETE | `/api/matches/:id/points/last` | Undo the last point |
| DELETE | `/api/matches/:id` | Delete a match (can be undone for a few seconds) |
| POST | `/api/matches/:id/restore` | Undo a delete |
| GET | `/api/health` | Check that the server and database respond |

Only the ordered list of point winners is stored; the score is computed from it in `shared/score.js`, so undo is always exact.

## Run locally

```bash
npm install          # also installs and builds the front end
npm run dev          # API and built app on http://localhost:3001
cd front && npm run dev   # optional: live-reload front end on http://localhost:5173
npm test             # scoring and API tests
```

Set `MONGO_URL` to your MongoDB connection string. Without it the server uses a temporary in-memory store, handy for trying things out.

## Deploy on Render

Build command `npm install`, start command `npm start`, environment variable `MONGO_URL`.

## Usability study

[Report](https://docs.google.com/document/d/1Af3YKXUsz6LpSJlwvd_rjBlcDIbjodlz/edit?usp=sharing)
