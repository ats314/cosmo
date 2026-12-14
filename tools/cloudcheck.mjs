/* @lane fast */
/* The account service and the client that talks to it, with no network.

   Every other harness blocks or ignores outside requests, which is right for
   them and means none of them can say anything about accounts. This one runs
   the real function handlers against an in-memory store whose operations
   interleave, and the real runtime against an intercepted fetch, and checks
   the four things that were once wrong at the same time:

     - simultaneous saves can never lower a record or lose a taught flag
     - a transfer code opens an account once, however many devices present it
     - a restored session reconciles in both directions and survives offline
     - the first pageview of a visit is actually sent

   No production account, score or event is touched. */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
import { seededMath, seedLine } from './lib/rng.mjs';

console.log(seedLine('cloudcheck'));
const root = new URL('../', import.meta.url);
const fakeURL = new URL('tools/lib/fake-blobs.mjs', root).href;
registerHooks({
  resolve(specifier, context, next) {
    return specifier === '@netlify/blobs' ? { url: fakeURL, shortCircuit: true } : next(specifier, context);
  },
});
const { resetBlobs, peek, fail } = await import(fakeURL);
const { default: progress } = await import(new URL('netlify/functions/progress.mjs', root).href);
const { default: auth } = await import(new URL('netlify/functions/auth.mjs', root).href);

let passed = 0;
const ok = name => { passed++; console.log('ok    ' + name); };

/* ---------- the service ---------- */
const call = async (fn, path, { method = 'POST', body, tok } = {}) => {
  const headers = { 'content-type': 'application/json' };
  if (tok) headers.authorization = `Bearer ${tok.id}.${tok.key}`;
  const res = await fn(new Request('https://cosmo.test' + path,
    { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), {});
  return { status: res.status, json: await res.json() };
};
const account = async name => (await call(auth, '/api/auth', { body: { action: 'create', name } })).json;
const put = (tok, doc) => call(progress, '/api/progress', { method: 'PUT', body: { doc }, tok });

{
  resetBlobs();
  const tok = await account('Ada');
  /* Two devices, one instant, an account with no document yet. */
  const [a, b] = await Promise.all([
    put(tok, { best: '300', seen: 'spiral' }),
    put(tok, { best: '200', seen: 'wall', groove: '1' }),
  ]);
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  let doc = peek('cosmo-progress', 'u/' + tok.id);
  assert.equal(doc.best, '300', 'a simultaneous lower save lowered the record');
  assert.deepEqual(doc.seen.split(',').sort(), ['spiral', 'wall'], 'a simultaneous save lost a taught formation');
  assert.equal(doc.groove, '1');

  /* A crowd against an existing document: every proposal must survive. */
  const n = 6;
  const all = await Promise.all(Array.from({ length: n }, (_, i) =>
    put(tok, { best: String(1000 + ((i * 7) % n) * 100), runs: String(i), seen: 'k' + i })));
  assert.ok(all.every(r => r.status === 200), 'a contended save was refused: ' + all.map(r => r.status));
  doc = peek('cosmo-progress', 'u/' + tok.id);
  assert.equal(doc.best, String(1000 + (n - 1) * 100));
  assert.equal(doc.runs, String(n - 1));
  for (let i = 0; i < n; i++) assert.ok(doc.seen.split(',').includes('k' + i), 'lost taught key k' + i);
  for (const r of all) assert.ok(+r.json.doc.best >= 1000, 'a save answered with less than it was given');
  ok('simultaneous cloud saves keep the highest record and every taught flag');
}

{
  resetBlobs();
  const tok = await account('Bea');
  const link = code => call(auth, '/api/auth', { body: { action: 'link', code } });
  const mint = async () => (await call(auth, '/api/auth', { body: { action: 'code' }, tok })).json.code;

  let code = await mint();
  const tries = await Promise.all(Array.from({ length: 5 }, () => link(code)));
  assert.equal(tries.filter(r => r.status === 200).length, 1,
    'a transfer code opened the account ' + tries.filter(r => r.status === 200).length + ' times');
  assert.equal(tries.find(r => r.status === 200).json.key, tok.key);
  assert.equal((await link(code)).status, 404, 'a spent code was accepted later');

  /* A delete that fails must leave a closed door, not a reusable code. */
  code = await mint();
  fail.delete = true;
  assert.equal((await link(code)).status, 200);
  assert.equal((await link(code)).status, 404, 'a code survived a failed delete');
  fail.delete = false;

  /* The same six characters issued again later are a new code. */
  assert.equal((await link(await mint())).status, 200);
  ok('a transfer code opens an account exactly once');
}

/* ---------- the client ---------- */
const source = await readFile(new URL('src/game/runtime.js', root), 'utf8');
const s0 = source.indexOf('// @runtime-body:start'), s1 = source.indexOf('// @runtime-body:end');
const body = 'const host = __HOST;\n' + source.slice(source.indexOf('\n', s0) + 1, s1);
const flush = async () => { for (let i = 0; i < 40; i++) await new Promise(r => setImmediate(r)); };

/* One page load. `server` is the account's stored document, or null for a
   dead network; requests are answered by the real merge rules. */
function boot({ store = {}, server = {}, hostname = 'cosmo.test' } = {}) {
  const { merge } = boot.records;
  const net = { server, requests: [], beacons: [], timers: [], listeners: {}, store };
  const ctx = () => new Proxy({}, {
    get(t, key) {
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (key === 'measureText') return () => ({ width: 50 });
      if (key === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (key === 'canvas') return {};
      return t[key] ?? (() => {});
    }, set(t, key, value) { t[key] = value; return true; },
  });
  const canvas = () => ({ width: 390, height: 844, style: {}, getContext: kind => kind === '2d' ? ctx() : null,
    addEventListener() {}, removeEventListener() {} });
  const cv = canvas();
  const sandbox = {
    document: { hidden: false, getElementById: id => id === 'c' ? cv : {}, createElement: canvas,
      head: { appendChild() {} }, addEventListener() {}, removeEventListener() {} },
    navigator: { userAgent: 'cloudcheck', platform: 'X', maxTouchPoints: 0,
      sendBeacon(url, data) { net.beacons.push({ url, data: JSON.parse(data) }); return true; } },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    location: { origin: 'https://' + hostname, protocol: 'https:', hostname, href: 'https://' + hostname + '/', pathname: '/', search: '' },
    performance: { now: () => 0 }, matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ paddingTop: '0', paddingBottom: '0' }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    setTimeout: (fn, ms) => { net.timers.push({ fn, ms }); return net.timers.length; },
    clearTimeout: id => { if (net.timers[id - 1]) net.timers[id - 1].fn = null; },
    fetch(url, o = {}) {
      const path = String(url).replace(/^https:\/\/[^/]+/, ''), method = o.method || 'GET';
      net.requests.push({ path, method, body: o.body ? JSON.parse(o.body) : null });
      if (net.server === null) return Promise.reject(new Error('offline'));
      if (path !== '/api/progress') return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
      if (method === 'PUT') net.server = merge(net.server, JSON.parse(o.body).doc);
      const doc = JSON.parse(JSON.stringify(net.server));
      return Promise.resolve({ ok: true, status: 200, json: async () => ({ ok: true, doc }) });
    },
    Math: seededMath(), console, JSON, Date, Array, Object, Number, String, Boolean, Float32Array,
    Promise, Error, Infinity, NaN, isNaN, parseInt, parseFloat,
  };
  sandbox.window = new Proxy(sandbox, { get(t, key) {
    if (key === 'innerWidth') return 390;
    if (key === 'innerHeight') return 844;
    if (key === 'devicePixelRatio') return 1;
    if (key === 'AudioContext' || key === 'webkitAudioContext') return undefined;
    if (key === 'addEventListener') return (ev, fn) => { (net.listeners[ev] ??= []).push(fn); };
    if (key === 'removeEventListener') return (ev, fn) => { net.listeners[ev] = (net.listeners[ev] || []).filter(f => f !== fn); };
    return t[key];
  }, set(t, key, value) { t[key] = value; return true; }, deleteProperty(t, key) { delete t[key]; return true; } });
  sandbox.__HOST = { externalLoop: true, externalLifecycle: true, canvas: cv, context: ctx(), width: 390, height: 844, dpr: 1 };
  vm.createContext(sandbox);
  vm.runInContext(body, sandbox, { filename: 'src/game/runtime.js' });
  net.run = code => vm.runInContext(code, sandbox);
  net.puts = () => net.requests.filter(r => r.method === 'PUT');
  /* Fire the pending timers, as the clock would. */
  net.elapse = async () => { for (const t of net.timers.splice(0)) if (t.fn) t.fn(); await flush(); };
  return net;
}
boot.records = await import(new URL('netlify/lib/records.mjs', root).href);

const AUTH = JSON.stringify({ id: '11111111-2222-3333-4444-555555555555', key: 'ab'.repeat(32), name: 'Ada' });
const signedIn = extra => ({ 'cometloop:auth': AUTH, ...extra });

{
  const net = boot();
  const views = net.beacons.filter(b => b.data.event === '$pageview');
  assert.equal(views.length, 1, 'a visit sent ' + views.length + ' pageviews at startup');
  const p = views[0].data.properties;
  assert.equal(p.swipe_mode, 'radial'); assert.equal(p.play_mode, 'skill');
  assert.equal(p.$process_person_profile, false);
  assert.equal(net.requests.length, 0, 'a signed-out load made an account request');

  const chosen = boot({ store: { 'cometloop:swipe': 'screen' } });
  assert.equal(chosen.beacons[0].data.properties.swipe_mode, 'screen', 'the pageview ignores the saved control scheme');
  assert.equal(boot({ hostname: 'localhost' }).beacons.length, 0, 'a local copy sent telemetry');
  ok('a visit sends exactly one pageview, carrying the device\'s control scheme');
}

{
  /* This device is ahead of the server. */
  const net = boot({ server: { best: '100', gl: '1' },
    store: signedIn({ 'cometloop:best': '300', 'cometloop:gl': '3', 'cometloop:hopped': '1', 'cometloop:seen': 'spiral,wall' }) });
  await flush();
  assert.equal(net.puts().length, 1, 'a restored session that was ahead never uploaded');
  assert.equal(net.server.best, '300'); assert.equal(net.server.gl, '3'); assert.equal(net.server.hopped, '1');
  assert.deepEqual(net.server.seen.split(',').sort(), ['spiral', 'wall']);
  assert.equal(net.store['cometloop:cloudpend'], undefined, 'an acknowledged write stayed queued');
  ok('a restored session uploads what this device is ahead on');
}

{
  /* The server is ahead of this device. */
  const net = boot({ server: { best: '300', gl: '4', runs: '9', groove: '1', hopped: '1', landed: '1', seen: 'spiral', seen2: 'wall' },
    store: signedIn({ 'cometloop:best': '100' }) });
  await flush();
  assert.equal(net.run('G.best'), 300);
  assert.equal(net.store['cometloop:best'], '300', 'a cloud record was shown but never written to this device');
  assert.equal(net.store['cometloop:gl'], '4');
  assert.equal(net.store['cometloop:runs'], '9');
  assert.equal(net.run('G.didGroove&&G.everHopped&&G.everLanded'), true, 'cloud taught flags were not adopted');
  assert.equal(net.store['cometloop:groove'], '1');
  assert.equal(net.run('!!G.seen.spiral&&!!G.seen2.wall'), true, 'cloud introductions were not adopted');
  assert.equal(net.puts().length, 0, 'a device with nothing new uploaded anyway');
  ok('a restored session adopts and keeps what the server is ahead on');
}

{
  /* No network at load, then it returns. */
  const store = signedIn({ 'cometloop:best': '500' });
  const net = boot({ server: null, store });
  await flush();
  assert.equal(net.run('G.best'), 500, 'offline play lost its local record');
  assert.equal(JSON.parse(store['cometloop:cloudpend']).best, '500', 'an offline record was not queued on disk');
  net.run('muted=true;savePref("cometloop:muted","1")');
  await net.elapse();
  assert.equal(JSON.parse(store['cometloop:cloudpend']).muted, '1', 'a failed write was dropped');

  net.server = { best: '200', muted: '0' };
  assert.ok(net.listeners.online?.length, 'nothing listens for the network returning');
  net.listeners.online[0]();
  await flush();
  assert.equal(net.server.best, '500', 'a record set offline never reached the server');
  assert.equal(net.server.muted, '1');
  assert.equal(store['cometloop:cloudpend'], undefined);

  /* The queue is durable: a reload while still offline keeps the mute. */
  const store2 = signedIn({ 'cometloop:best': '500', 'cometloop:muted': '1', 'cometloop:cloudpend': '{"muted":"1"}' });
  const again = boot({ server: { muted: '0', best: '500' }, store: store2 });
  await flush();
  assert.equal(again.run('muted'), true, 'a mute chosen offline was undone by the stale cloud copy');
  assert.equal(again.server.muted, '1');

  /* A timed retry, with no `online` event at all. */
  const quiet = boot({ server: null, store: signedIn({ 'cometloop:best': '700' }) });
  await flush();
  quiet.server = {};
  await quiet.elapse();
  assert.equal(quiet.server.best, '700', 'a failed sync was never retried');

  /* Signing out forgets what was owed and stops asking. */
  const out = boot({ server: null, store: signedIn({ 'cometloop:best': '50' }) });
  await flush();
  out.run('cloudSignOut(true)');
  const before = out.requests.length;
  await out.elapse(); out.listeners.online[0](); await flush();
  assert.equal(out.requests.length, before, 'a signed-out device kept calling the account service');
  assert.equal(out.store['cometloop:cloudpend'], undefined);
  assert.equal(out.store['cometloop:best'], '50', 'signing out took the device\'s own record');

  /* Teardown removes the listener and the timer. */
  const gone = boot({ server: null, store: signedIn({}) });
  await flush();
  gone.run('runtimeDestroy()');
  assert.equal((gone.listeners.online || []).length, 0, 'a destroyed runtime still listens for the network');
  const n = gone.requests.length;
  await gone.elapse();
  assert.equal(gone.requests.length, n, 'a destroyed runtime retried a sync');
  ok('offline writes are queued on disk and delivered when the network returns');
}

console.log(`\ncloudcheck: ${passed} checks passed`);
