import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

delete process.env.MONGO_URL;                    // use the in-memory store
const { default: app } = await import("../app.js");

let server, base;
before(() => new Promise((r) => { server = http.createServer(app).listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api`; r(); }); }));
after(() => server.close());

const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};

test("full CRUD cycle", async () => {
  let r = await call("POST", "/matches", { playerA: "  Ana ", playerB: "Ben", bestOf: 3 });
  assert.equal(r.status, 201);
  const id = r.body.id;
  assert.equal(r.body.playerA, "Ana");
  assert.equal(r.body.firstServer, "A");
  assert.equal(r.body.score.server, "A");

  r = await call("GET", "/matches");
  assert.equal(r.body.length, 1);

  for (let i = 0; i < 3; i++) await call("POST", `/matches/${id}/points`, { winner: "A" });
  r = await call("GET", `/matches/${id}`);
  assert.deepEqual(r.body.score.points, { a: "40", b: "0" });

  r = await call("DELETE", `/matches/${id}/points/last`);
  assert.deepEqual(r.body.score.points, { a: "30", b: "0" });

  r = await call("PATCH", `/matches/${id}`, { playerB: "Benoît" });
  assert.equal(r.body.playerB, "Benoît");

  r = await call("PATCH", `/matches/${id}`, { firstServer: "B" });
  assert.equal(r.body.score.server, "B");
  assert.equal((await call("PATCH", `/matches/${id}`, { firstServer: "C" })).status, 400);
  assert.equal((await call("POST", "/matches", { playerA: "A", playerB: "B", firstServer: "X" })).status, 400);

  r = await call("DELETE", `/matches/${id}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.undoSeconds, 5);
  r = await call("GET", `/matches/${id}`);
  assert.equal(r.status, 404);

  // Undo the delete: the match comes back with its score
  r = await call("POST", `/matches/${id}/restore`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.score.points, { a: "30", b: "0" });
  assert.equal((await call("GET", `/matches/${id}`)).status, 200);
  assert.equal((await call("POST", `/matches/${id}/restore`)).status, 410);

  await call("DELETE", `/matches/${id}`);
});

test("validation and match end", async () => {
  assert.equal((await call("POST", "/matches", { playerA: "", playerB: "B" })).status, 400);
  assert.equal((await call("POST", "/matches", { playerA: "A", playerB: "B", bestOf: 4 })).status, 400);
  const { body } = await call("POST", "/matches", { playerA: "A", playerB: "B", bestOf: 3 });
  assert.equal((await call("POST", `/matches/${body.id}/points`, { winner: "C" })).status, 400);
  assert.equal((await call("DELETE", `/matches/${body.id}/points/last`)).status, 409);
  for (let i = 0; i < 48; i++) await call("POST", `/matches/${body.id}/points`, { winner: "A" });
  const r = await call("POST", `/matches/${body.id}/points`, { winner: "A" });
  assert.equal(r.status, 409);
  assert.equal(r.body.match.score.winner, "A");
  assert.equal((await call("GET", "/matches/not-an-id")).status, 404);
});
