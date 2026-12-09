// Tennis scoring, computed from the ordered list of point winners ("A" or "B").
// Keeping only the point history makes undo exact: remove the last point and recompute.

const LABELS = ["0", "15", "30", "40"];

// firstServer ("A" or "B") is who served the first game. The server changes every game;
// in a tiebreak the first server serves one point, then the players take turns every two points.
export function computeScore(points = [], bestOf = 3, firstServer = null) {
  const setsToWin = Math.ceil(bestOf / 2);
  const sets = [];                 // finished sets: { a, b, tiebreak: { a, b } | null }
  const games = { a: 0, b: 0 };    // games in the current set
  const raw = { a: 0, b: 0 };      // points in the current game
  const setsWon = { a: 0, b: 0 };
  let tiebreak = false;
  let winner = null;
  let lastEvent = null;            // "game" | "set" | "match" for the latest point
  let gamesPlayed = 0;             // every game of the match so far, tiebreaks included

  for (const p of points) {
    if (winner) break;
    const side = p === "A" ? "a" : "b";
    const other = side === "a" ? "b" : "a";
    raw[side] += 1;
    lastEvent = null;

    const target = tiebreak ? 7 : 4;
    if (raw[side] >= target && raw[side] - raw[other] >= 2) {
      const tb = tiebreak ? { a: raw.a, b: raw.b } : null;
      raw.a = 0; raw.b = 0;
      games[side] += 1;
      gamesPlayed += 1;
      lastEvent = "game";

      const setOver = tiebreak || (games[side] >= 6 && games[side] - games[other] >= 2);
      if (setOver) {
        sets.push({ a: games.a, b: games.b, tiebreak: tb });
        setsWon[side] += 1;
        games.a = 0; games.b = 0;
        lastEvent = "set";
        if (setsWon[side] === setsToWin) { winner = p; lastEvent = "match"; }
      }
      tiebreak = games.a === 6 && games.b === 6;
    }
  }

  let display, call = null;
  if (tiebreak) {
    display = { a: String(raw.a), b: String(raw.b) };
    call = "tiebreak";
  } else if (raw.a >= 3 && raw.b >= 3) {
    if (raw.a === raw.b) { display = { a: "40", b: "40" }; call = "deuce"; }
    else if (raw.a > raw.b) { display = { a: "Ad", b: "40" }; call = "advantageA"; }
    else { display = { a: "40", b: "Ad" }; call = "advantageB"; }
  } else {
    display = { a: LABELS[raw.a], b: LABELS[raw.b] };
  }
  if (winner) { display = { a: "", b: "" }; call = winner === "A" ? "wonA" : "wonB"; }

  let server = null;
  if (firstServer && !winner) {
    const other = (s) => (s === "A" ? "B" : "A");
    const gameServer = gamesPlayed % 2 === 0 ? firstServer : other(firstServer);
    const tbPoints = raw.a + raw.b;
    server = tiebreak && Math.floor((tbPoints + 1) / 2) % 2 === 1 ? other(gameServer) : gameServer;
  }

  return { bestOf, sets, games, points: display, raw, tiebreak, setsWon, winner, call, lastEvent, server };
}
