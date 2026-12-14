/* READ, CHANGE, WRITE — AS ONE STEP OR NOT AT ALL.

   Strong consistency makes each read and each write true; it does not make a
   read followed by a write one operation. Two requests that both read the same
   document, both change it and both store it leave the second writer's version
   standing, built on a base that never saw the first. For a save file that is
   a record going DOWN: bests of 300 and 200 posted together could finish as
   200, and a taught flag could vanish with it.

   So every write here names the version it was computed from. The store
   refuses it if that version is no longer current, and the caller reads again
   and recomputes. Nothing is ever stored that was not derived from what it
   replaces. */

const pause = ms => new Promise(r => setTimeout(r, ms));

/* Apply `change(current)` to the JSON document at `key` and store the result,
   retrying while other writers get there first. Returns the stored document,
   or null if the contention never cleared — the caller must treat null as a
   failure and say so; pretending the write landed is the bug this replaces. */
export async function fold(store, key, change, tries = 8) {
  for (let i = 0; i < tries; i++) {
    const cur = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const next = change(cur ? cur.data || {} : {});
    /* An entry with no version cannot be written conditionally, and an
       unconditional write is exactly what this function exists to prevent. */
    if (cur && !cur.etag) throw new Error('stored entry carries no version');
    const res = await store.setJSON(key, next,
      cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res && res.modified) return next;
    /* Jittered so two losers do not collide again on the same beat. */
    await pause(15 + Math.random() * 40 * (i + 1));
  }
  return null;
}

/* Take the JSON entry at `key` exactly once. Of any number of simultaneous
   callers one gets the record and every other gets null. The entry is first
   overwritten with a tombstone on the condition that it is still the version
   this caller read — that conditional write is the single point where a winner
   is chosen — and only then deleted. A failed delete leaves the tombstone,
   which reads as spent, so every failure path is a closed door. */
export async function takeOnce(store, key) {
  const cur = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
  if (!cur || !cur.data || cur.data.spent || !cur.etag) return null;
  const res = await store.setJSON(key, { spent: true }, { onlyIfMatch: cur.etag });
  if (!res || !res.modified) return null;
  await store.delete(key).catch(() => {});
  return cur.data;
}
