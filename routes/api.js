import express from "express";
import { myDB } from "../db/MyMongoDB.js";
import { computeScore } from "../shared/score.js";

const router = express.Router();

const serialize = (doc) => ({
  id: String(doc._id),
  playerA: doc.playerA,
  playerB: doc.playerB,
  bestOf: doc.bestOf,
  points: doc.points,
  firstServer: doc.firstServer ?? null,
  pointsPlayed: doc.points.length,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
  score: computeScore(doc.points, doc.bestOf, doc.firstServer),
});

const cleanName = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
const validName = (v) => v.length >= 1 && v.length <= 40;
const validServer = (v) => v === "A" || v === "B";

// A deleted match is kept for a few seconds so the user can undo the delete.
const UNDO_SECONDS = 5;
const KEEP_MS = (UNDO_SECONDS + 3) * 1000; // a little longer than the Undo button shows, for slow connections
const recentlyDeleted = new Map(); // id -> deleted match

// Wraps async handlers so errors reach the error middleware.
const h = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// READ all
router.get("/matches", h(async (req, res) => {
  res.json((await myDB.list()).map(serialize));
}));

// CREATE
router.post("/matches", h(async (req, res) => {
  const playerA = cleanName(req.body?.playerA);
  const playerB = cleanName(req.body?.playerB);
  const bestOf = Number(req.body?.bestOf ?? 3);
  const firstServer = req.body?.firstServer ?? "A";
  if (!validName(playerA) || !validName(playerB)) {
    return res.status(400).json({ error: "Each player needs a name of 1 to 40 characters." });
  }
  if (![3, 5].includes(bestOf)) {
    return res.status(400).json({ error: "A match is played as best of 3 or best of 5 sets." });
  }
  if (!validServer(firstServer)) {
    return res.status(400).json({ error: "firstServer must be \"A\" or \"B\"." });
  }
  const now = new Date();
  const doc = await myDB.create({ playerA, playerB, bestOf, firstServer, points: [], createdAt: now, updatedAt: now });
  res.status(201).json(serialize(doc));
}));

// READ one
router.get("/matches/:id", h(async (req, res) => {
  const doc = await myDB.get(req.params.id);
  if (!doc) return res.status(404).json({ error: "This match does not exist or was deleted." });
  res.json(serialize(doc));
}));

// UPDATE player names or who served first
router.patch("/matches/:id", h(async (req, res) => {
  const fields = {};
  if (req.body?.firstServer !== undefined) {
    if (!validServer(req.body.firstServer)) return res.status(400).json({ error: "firstServer must be \"A\" or \"B\"." });
    fields.firstServer = req.body.firstServer;
  }
  for (const key of ["playerA", "playerB"]) {
    if (req.body?.[key] !== undefined) {
      const v = cleanName(req.body[key]);
      if (!validName(v)) return res.status(400).json({ error: "Each player needs a name of 1 to 40 characters." });
      fields[key] = v;
    }
  }
  if (!Object.keys(fields).length) return res.status(400).json({ error: "Nothing to update." });
  const doc = await myDB.update(req.params.id, fields);
  if (!doc) return res.status(404).json({ error: "This match does not exist or was deleted." });
  res.json(serialize(doc));
}));

// UPDATE score: add a point
router.post("/matches/:id/points", h(async (req, res) => {
  const winner = req.body?.winner;
  if (winner !== "A" && winner !== "B") return res.status(400).json({ error: "winner must be \"A\" or \"B\"." });
  for (let attempt = 0; attempt < 3; attempt++) {
    const doc = await myDB.get(req.params.id);
    if (!doc) return res.status(404).json({ error: "This match does not exist or was deleted." });
    if (computeScore(doc.points, doc.bestOf).winner) {
      return res.status(409).json({ error: "The match is over. Undo the last point to keep scoring.", match: serialize(doc) });
    }
    const updated = await myDB.pushPoint(req.params.id, winner, doc.points.length);
    if (updated) return res.json(serialize(updated));
  }
  res.status(409).json({ error: "The score changed on another device. Refresh to see the latest score." });
}));

// UPDATE score: undo the last point
router.delete("/matches/:id/points/last", h(async (req, res) => {
  const doc = await myDB.popPoint(req.params.id);
  if (doc) return res.json(serialize(doc));
  const exists = await myDB.get(req.params.id);
  if (!exists) return res.status(404).json({ error: "This match does not exist or was deleted." });
  res.status(409).json({ error: "No point to undo yet.", match: serialize(exists) });
}));

// DELETE (can be undone for a few seconds)
router.delete("/matches/:id", h(async (req, res) => {
  const doc = await myDB.remove(req.params.id);
  if (!doc) return res.status(404).json({ error: "This match does not exist or was deleted." });
  const id = String(doc._id);
  recentlyDeleted.set(id, doc);
  setTimeout(() => recentlyDeleted.delete(id), KEEP_MS).unref();
  res.json({ undoSeconds: UNDO_SECONDS });
}));

// Undo a delete
router.post("/matches/:id/restore", h(async (req, res) => {
  const doc = recentlyDeleted.get(req.params.id);
  if (!doc) return res.status(410).json({ error: "Too late to undo: the match was deleted for good." });
  recentlyDeleted.delete(req.params.id);
  res.json(serialize(await myDB.restore(doc)));
}));

router.get("/health", h(async (req, res) => {
  await myDB.ping();
  res.json({ ok: true, store: myDB.kind });
}));

router.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "The server could not reach the database. Try again in a moment." });
});

export default router;
