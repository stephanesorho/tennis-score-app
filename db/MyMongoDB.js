import { MongoClient, ObjectId } from "mongodb";

// Matches are stored with their full point history; the score is derived from it.
// Without MONGO_URL (local development only) an in-memory store with the same API is used.

const DB_NAME = process.env.DB_NAME || "tennisScore";
const COL = "matches";

function mongoStore(url) {
  const client = new MongoClient(url);
  let colPromise;
  const col = () =>
    (colPromise ??= client.connect().then((c) => c.db(DB_NAME).collection(COL)));

  const toId = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null);

  return {
    kind: "mongodb",
    async list() {
      return (await col()).find({}).sort({ updatedAt: -1 }).limit(200).toArray();
    },
    async create(doc) {
      const res = await (await col()).insertOne(doc);
      return { ...doc, _id: res.insertedId };
    },
    async get(id) {
      const _id = toId(id);
      return _id ? (await col()).findOne({ _id }) : null;
    },
    async update(id, fields) {
      const _id = toId(id);
      if (!_id) return null;
      return (await col()).findOneAndUpdate(
        { _id },
        { $set: { ...fields, updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    },
    // Adds a point only if nobody else changed the match in between (expectedCount).
    async pushPoint(id, winner, expectedCount) {
      const _id = toId(id);
      if (!_id) return null;
      return (await col()).findOneAndUpdate(
        { _id, points: { $size: expectedCount } },
        { $push: { points: winner }, $set: { updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    },
    async popPoint(id) {
      const _id = toId(id);
      if (!_id) return null;
      return (await col()).findOneAndUpdate(
        { _id, "points.0": { $exists: true } },
        { $pop: { points: 1 }, $set: { updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    },
    // Returns the deleted match, so it can be put back with restore()
    async remove(id) {
      const _id = toId(id);
      if (!_id) return null;
      return (await col()).findOneAndDelete({ _id });
    },
    async restore(doc) {
      await (await col()).insertOne(doc);
      return doc;
    },
    async ping() {
      await (await col()).estimatedDocumentCount();
    },
  };
}

function memoryStore() {
  const docs = new Map();
  let n = 0;
  const copy = (d) => (d ? structuredClone(d) : null);
  return {
    kind: "memory",
    async list() {
      return [...docs.values()].sort((x, y) => y.updatedAt - x.updatedAt).map(copy);
    },
    async create(doc) {
      const _id = (++n).toString(16).padStart(24, "0");
      docs.set(_id, { ...doc, _id });
      return copy(docs.get(_id));
    },
    async get(id) { return copy(docs.get(id)); },
    async update(id, fields) {
      const d = docs.get(id);
      if (!d) return null;
      Object.assign(d, fields, { updatedAt: new Date() });
      return copy(d);
    },
    async pushPoint(id, winner, expectedCount) {
      const d = docs.get(id);
      if (!d || d.points.length !== expectedCount) return null;
      d.points.push(winner); d.updatedAt = new Date();
      return copy(d);
    },
    async popPoint(id) {
      const d = docs.get(id);
      if (!d || d.points.length === 0) return null;
      d.points.pop(); d.updatedAt = new Date();
      return copy(d);
    },
    async remove(id) {
      const d = docs.get(id);
      docs.delete(id);
      return copy(d);
    },
    async restore(doc) {
      docs.set(doc._id, copy(doc));
      return copy(doc);
    },
    async ping() {},
  };
}

export const myDB = process.env.MONGO_URL ? mongoStore(process.env.MONGO_URL) : memoryStore();

if (myDB.kind === "memory") {
  console.warn("MONGO_URL is not set: using a temporary in-memory store (data is lost on restart).");
}
