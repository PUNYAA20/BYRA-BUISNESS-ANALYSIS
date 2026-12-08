/**
 * Storage layer. Uses MongoDB when MONGODB_URI is configured, otherwise a
 * local JSON file (server/data/byra.json). Both expose the same async API, so
 * routes never need to know which one is active.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';

const COLLECTIONS = ['ventures', 'threads'];

/* ───────────────────────────── JSON file store ───────────────────────────── */
class FileStore {
  kind = 'file';
  data = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  #writeChain = Promise.resolve();

  async init() {
    await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
    try {
      const raw = await fs.readFile(config.dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      for (const c of COLLECTIONS) this.data[c] = Array.isArray(parsed[c]) ? parsed[c] : [];
    } catch (err) {
      if (err.code !== 'ENOENT') console.warn('[store] could not read data file, starting fresh:', err.message);
      await this.#persist();
    }
  }

  #persist() {
    // Serialise writes and write atomically (tmp file + rename).
    this.#writeChain = this.#writeChain.then(async () => {
      const tmp = `${config.dataFile}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(this.data, null, 2));
      await fs.rename(tmp, config.dataFile);
    }).catch((e) => console.error('[store] write failed:', e.message));
    return this.#writeChain;
  }

  async list(col) { return structuredClone(this.data[col]); }
  async get(col, id) {
    const doc = this.data[col].find((d) => d.id === id);
    return doc ? structuredClone(doc) : null;
  }
  async insert(col, doc) {
    const now = new Date().toISOString();
    const full = { id: doc.id || randomUUID(), createdAt: now, updatedAt: now, ...doc };
    this.data[col].unshift(full);
    await this.#persist();
    return structuredClone(full);
  }
  async update(col, id, patch) {
    const i = this.data[col].findIndex((d) => d.id === id);
    if (i === -1) return null;
    this.data[col][i] = { ...this.data[col][i], ...patch, id, updatedAt: new Date().toISOString() };
    await this.#persist();
    return structuredClone(this.data[col][i]);
  }
  async upsert(col, id, doc) {
    return (await this.get(col, id)) ? this.update(col, id, doc) : this.insert(col, { ...doc, id });
  }
  async remove(col, id) {
    const before = this.data[col].length;
    this.data[col] = this.data[col].filter((d) => d.id !== id);
    await this.#persist();
    return before !== this.data[col].length;
  }
  async removeWhere(col, pred) {
    this.data[col] = this.data[col].filter((d) => !pred(d));
    await this.#persist();
  }
}

/* ─────────────────────────────── MongoDB store ───────────────────────────── */
class MongoStore {
  kind = 'mongodb';
  async init() {
    const { MongoClient } = await import('mongodb');
    this.client = new MongoClient(config.mongo.uri, { serverSelectionTimeoutMS: 5000 });
    await this.client.connect();
    this.db = this.client.db(config.mongo.db);
    await this.db.collection('ventures').createIndex({ updatedAt: -1 });
  }
  #c(col) { return this.db.collection(col); }
  #out(doc) {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return { id: _id, ...rest };
  }
  async list(col) {
    const docs = await this.#c(col).find().sort({ createdAt: -1 }).toArray();
    return docs.map((d) => this.#out(d));
  }
  async get(col, id) { return this.#out(await this.#c(col).findOne({ _id: id })); }
  async insert(col, doc) {
    const now = new Date().toISOString();
    const { id, ...rest } = doc;
    const full = { _id: id || randomUUID(), createdAt: now, updatedAt: now, ...rest };
    await this.#c(col).insertOne(full);
    return this.#out(full);
  }
  async update(col, id, patch) {
    const { id: _ignored, _id, ...rest } = patch;
    const res = await this.#c(col).findOneAndUpdate(
      { _id: id },
      { $set: { ...rest, updatedAt: new Date().toISOString() } },
      { returnDocument: 'after' },
    );
    return this.#out(res && 'value' in res ? res.value : res);
  }
  async upsert(col, id, doc) {
    return (await this.get(col, id)) ? this.update(col, id, doc) : this.insert(col, { ...doc, id });
  }
  async remove(col, id) {
    const r = await this.#c(col).deleteOne({ _id: id });
    return r.deletedCount > 0;
  }
  async removeWhere(col, pred) {
    const all = await this.list(col);
    const ids = all.filter(pred).map((d) => d.id);
    if (ids.length) await this.#c(col).deleteMany({ _id: { $in: ids } });
  }
}

export let store;

export async function initStore() {
  if (config.mongo.uri) {
    try {
      const m = new MongoStore();
      await m.init();
      store = m;
      console.log(`[store] connected to MongoDB (${config.mongo.db})`);
      return store;
    } catch (err) {
      console.warn(`[store] MongoDB unavailable (${err.message}). Falling back to local file store.`);
    }
  }
  const f = new FileStore();
  await f.init();
  store = f;
  console.log(`[store] using local file store → ${config.dataFile}`);
  return store;
}
