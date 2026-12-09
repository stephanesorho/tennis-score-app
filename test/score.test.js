import { test } from "node:test";
import assert from "node:assert/strict";
import { computeScore } from "../shared/score.js";

const rep = (s, n) => Array(n).fill(s);
const game = (w) => rep(w, 4);

test("points go 0, 15, 30, 40", () => {
  assert.deepEqual(computeScore([]).points, { a: "0", b: "0" });
  assert.deepEqual(computeScore(["A"]).points, { a: "15", b: "0" });
  assert.deepEqual(computeScore(["A", "A", "B"]).points, { a: "30", b: "15" });
  assert.deepEqual(computeScore(rep("A", 3)).points, { a: "40", b: "0" });
});

test("deuce and advantage", () => {
  const d = [...rep("A", 3), ...rep("B", 3)];
  assert.equal(computeScore(d).call, "deuce");
  assert.deepEqual(computeScore([...d, "B"]).points, { a: "40", b: "Ad" });
  assert.equal(computeScore([...d, "B", "A"]).call, "deuce");
  const s = computeScore([...d, "A", "A"]);
  assert.deepEqual(s.games, { a: 1, b: 0 });
  assert.equal(s.lastEvent, "game");
});

test("a set needs 6 games with a 2-game lead", () => {
  let pts = [];
  for (let i = 0; i < 5; i++) pts.push(...game("A"), ...game("B"));   // 5-5
  pts.push(...game("A"));                                               // 6-5
  assert.deepEqual(computeScore(pts).games, { a: 6, b: 5 });
  pts.push(...game("A"));                                               // 7-5
  const s = computeScore(pts);
  assert.deepEqual(s.sets, [{ a: 7, b: 5, tiebreak: null }]);
  assert.deepEqual(s.setsWon, { a: 1, b: 0 });
});

test("tiebreak at 6-6, first to 7 by 2", () => {
  let pts = [];
  for (let i = 0; i < 6; i++) pts.push(...game("A"), ...game("B"));   // 6-6
  let s = computeScore(pts);
  assert.equal(s.tiebreak, true);
  pts.push(...rep("A", 6), ...rep("B", 6));                             // 6-6 in tiebreak
  s = computeScore(pts);
  assert.deepEqual(s.points, { a: "6", b: "6" });
  pts.push("B", "B");
  s = computeScore(pts);
  assert.deepEqual(s.sets[0], { a: 6, b: 7, tiebreak: { a: 6, b: 8 } });
  assert.equal(s.tiebreak, false);
});

test("best of 3 ends after 2 sets, extra points are ignored", () => {
  const set = (w) => Array.from({ length: 6 }, () => game(w)).flat();
  const s = computeScore([...set("B"), ...set("B"), "A", "A"], 3);
  assert.equal(s.winner, "B");
  assert.equal(s.call, "wonB");
  assert.equal(s.sets.length, 2);
});

test("best of 5 needs 3 sets", () => {
  const set = (w) => Array.from({ length: 6 }, () => game(w)).flat();
  assert.equal(computeScore([...set("A"), ...set("A")], 5).winner, null);
  assert.equal(computeScore([...set("A"), ...set("A"), ...set("A")], 5).winner, "A");
});

test("the server changes every game, and every two points in a tiebreak", () => {
  assert.equal(computeScore([]).server, null);                       // no first server chosen
  assert.equal(computeScore([], 3, "A").server, "A");
  assert.equal(computeScore(["B", "A"], 3, "A").server, "A");          // same game
  assert.equal(computeScore(game("B"), 3, "A").server, "B");           // next game
  assert.equal(computeScore([...game("B"), ...game("A")], 3, "B").server, "B");
  let pts = [];
  for (let i = 0; i < 6; i++) pts.push(...game("A"), ...game("B"));   // 6-6 after 12 games
  const order = [];
  for (let k = 0; k < 6; k++) order.push(computeScore([...pts, ...rep("A", k)], 3, "A").server);
  assert.deepEqual(order, ["A", "B", "B", "A", "A", "B"]);              // 1 point, then every 2
  // After the tiebreak (game 13), the other player serves the first game of the next set
  const next = computeScore([...pts, ...rep("A", 7)], 3, "A");
  assert.deepEqual(next.sets.length, 1);
  assert.equal(next.server, "B");
  assert.equal(computeScore([...pts, ...rep("A", 7)], 3, "B").server, "A");
});

test("no server once the match is over", () => {
  const pts = Array(48).fill("A");
  assert.equal(computeScore(pts, 3, "A").winner, "A");
  assert.equal(computeScore(pts, 3, "A").server, null);
});
