/* An in-memory stand-in for @netlify/blobs with the two properties the real
   store has that matter to a concurrency check: every operation is a separate
   asynchronous step, so callers genuinely interleave, and a conditional write
   is decided at the instant it lands. Nothing here reaches a network. */
const stores = new Map();
let version = 0;
const tick = () => new Promise(r => setImmediate(r));

export function resetBlobs() { stores.clear(); }
export function peek(name, key) {
  const e = stores.get(name)?.get(key);
  return e ? JSON.parse(e.body) : null;
}
/* Let a test break one operation: fail.delete = true makes delete reject. */
export const fail = {};

export function getStore(opts) {
  const name = typeof opts === 'string' ? opts : opts.name;
  if (!stores.has(name)) stores.set(name, new Map());
  const m = stores.get(name);
  const write = async (key, body, o = {}) => {
    await tick();
    const cur = m.get(key);
    if (o.onlyIfNew && cur) return { modified: false };
    if ('onlyIfMatch' in o && (!cur || cur.etag !== o.onlyIfMatch)) return { modified: false };
    const etag = 'v' + (++version);
    m.set(key, { body, etag });
    return { modified: true, etag };
  };
  return {
    async get(key) { await tick(); const e = m.get(key); return e ? JSON.parse(e.body) : null; },
    async getWithMetadata(key) {
      await tick();
      const e = m.get(key);
      return e ? { data: JSON.parse(e.body), etag: e.etag, metadata: {} } : null;
    },
    set: write,
    setJSON: (key, data, o) => write(key, JSON.stringify(data), o),
    async delete(key) { await tick(); if (fail.delete) throw new Error('delete failed'); m.delete(key); },
  };
}
