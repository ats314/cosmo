/* From level 4 the last nine seconds of every thirty are a rest: no new red
   arrives and stars come faster. The peaks between rests are untouched, and
   levels 1-3, the lab, the intro and a black hole never rest. */
import assert from 'node:assert/strict';
import { flightSandbox } from './flight-sandbox.mjs';

export function verifyBreath(source) {
  let cases = 0;
  const at = (rig, level, age) => rig.run(`G.level=${level};G.started=G.t-${age};breathing()`);
  const rig = flightSandbox(source, 311);
  rig.run('ensureAudio();startGame()');
  rig.run('G.intro=false;G.teach=0');
  const [period, rest, from] = rig.run('[BREATH_PERIOD,BREATH_REST,BREATH_LEVEL]');
  assert(rest >= 6 && rest <= period / 2, 'a rest is long enough to feel and short enough to leave the level its peaks');

  for (let level = 1; level <= 6; level++) {
    for (let cycle = 0; cycle < 3; cycle++) {
      const base = cycle * period;
      assert.equal(at(rig, level, base + 1), false, `L${level}: a cycle opens with a rest`);
      assert.equal(at(rig, level, base + period - rest - 0.5), false, `L${level}: the rest starts early`);
      assert.equal(at(rig, level, base + period - rest + 0.5), level >= from, `L${level}: rest window wrong`);
      assert.equal(at(rig, level, base + period - 0.5), level >= from, `L${level}: rest ends early`);
      cases++;
    }
  }
  const inRest = period - rest + 0.5;
  rig.run(`G.level=5;G.started=G.t-${inRest};LAB.on=true`);
  assert.equal(rig.run('breathing()'), false, 'the lab rests');
  rig.run('LAB.on=false;G.intro=true');
  assert.equal(rig.run('breathing()'), false, 'the intro rests');
  rig.run('G.intro=false');
  cases += 2;

  /* Played, not just asked: across a rest no shard is added, and the ones
     standing run out; outside one the board fills again. */
  const play = flightSandbox(source, 1907);
  play.run('ensureAudio();startGame()');
  play.run(`G.intro=false;G.level=5;G.started=G.t-${period - rest - 14}`);
  const step = () => { play.run('G.teach=0;G.build=0;G.shields=3'); play.step(); };
  let peak = 0, added = 0, low = 99, resting = 0;
  for (let i = 0; i < 60 * (14 + rest + 12); i++) {
    step();
    const [on, n] = play.run('[breathing(),G.spikes.length]');
    if (!on && resting === 0) peak = Math.max(peak, n);
    if (on) {
      resting++;
      const fresh = play.run('(()=>{let n=0;for(const s of G.spikes)if(!s.__met){s.__met=1;n++}return n})()');
      if (resting > 1) added += fresh;
      low = Math.min(low, n);
    }
  }
  assert(resting > 60 * (rest - 1), `the run never reached its rest (${resting} frames)`);
  assert(peak >= 3, `the board never filled before the rest (peak ${peak}), so its emptying would prove nothing`);
  assert.equal(added, 0, `${added} shards arrived during a rest`);
  assert(low <= 1, `the board never cleared during a rest (lowest ${low})`);
  assert.equal(play.run('G.state'), 'playing', 'the run ended before the check finished');
  assert(play.run('G.spikes.length') >= 2, 'threats did not return after the rest');
  cases++;

  /* CONSTELLATIONS ride the same clock on every level. */
  const lay = (level, seed = 311) => {
    const r = flightSandbox(source, seed);
    r.run('ensureAudio();startGame()');
    r.run(`G.intro=false;G.teach=0;G.level=${level};G.nRings=3;G.spikes.length=0;G.started=G.t-${period - rest - 0.05}`);
    for (let i = 0; i < 8 && !r.run('!!G.con'); i++) { r.run('G.teach=0;G.spikes.length=0;G.shields=3'); r.step(); }
    return r;
  };
  const conStars = r => r.run('G.stars.filter(s=>s.con).length');
  const take = (r, i) => r.run(`(()=>{const s=G.stars.find(z=>z.con&&z.conI===${i});if(!s)return false;G.spikes.length=0;G.angle=s.a;G.ringI=s.ring;G.hopFromI=s.ring;G.hopP=1;update(0);return !G.stars.includes(s)})()`);
  for (const level of [1, 2, 5]) {
    const r = lay(level);
    assert(r.run('!!G.con'), `L${level}: no constellation at ${period - rest}s`);
    const n = r.run('CON_N');
    assert.equal(conStars(r), n, `L${level}: a constellation is ${n} stars`);
    assert(r.run('G.con.pts.every(p=>p.ring>=0&&p.ring<G.nRings)'), `L${level}: a constellation star sits off the board`);
    const before = r.run('[G.score,G.cons]');
    let ordinary = 0;
    for (let i = 0; i < n; i++) {
      const was = r.run('G.score');
      assert(take(r, i), `L${level}: star ${i} was not caught by flying through it`);
      if (i < n - 1) { ordinary += r.run('G.score') - was; assert.equal(r.run('G.cons'), before[1], `L${level}: paid before the figure was whole`); }
    }
    assert.equal(r.run('G.cons'), before[1] + 1, `L${level}: completing the figure did not count`);
    assert.equal(r.run('G.con.pay'), 30 * level, `L${level}: completion pays 30 a level`);
    assert(r.run('G.score') - before[0] >= ordinary + 30 * level, `L${level}: the completion bonus never reached the score`);
    for (let i = 0; i < 150; i++) { r.run('G.teach=0;G.spikes.length=0;G.shields=3'); r.step(); }
    assert.equal(r.run('G.con'), null, `L${level}: the finished figure never cleared`);
    assert.equal(r.run('G.cons'), before[1] + 1, `L${level}: one figure counted twice, or a second was laid in the same cycle`);
    cases++;
  }
  {
    /* Miss one and the rest go with it: nothing paid, nothing taken. */
    const r = lay(3, 1907);
    const score = r.run('G.score');
    r.run('G.stars.splice(G.stars.findIndex(s=>s.con),1)');
    r.run('G.teach=0;G.spikes.length=0'); r.step();
    assert.equal(conStars(r), 0, 'a broken constellation left orphan stars');
    assert.equal(r.run('G.cons'), 0, 'a broken constellation counted');
    assert(r.run('G.score') - score < 30, 'a broken constellation paid its bonus');
    cases++;
    /* The next cycle brings another. */
    r.run(`G.started=G.t-${2 * period - rest - 0.05}`);
    for (let i = 0; i < 90 && !r.run('!!G.con&&!G.con.done'); i++) { r.run('G.teach=0;G.spikes.length=0;G.shields=3'); r.step(); }
    assert.equal(conStars(r), r.run('CON_N'), 'the next cycle laid no constellation');
    cases++;
  }
  {
    const r = flightSandbox(source, 311);
    r.run('ensureAudio();startGame()');
    r.run(`G.intro=false;G.teach=0;LAB.on=true;G.started=G.t-${period - rest - 0.05}`);
    for (let i = 0; i < 30; i++) { r.run('G.teach=0'); r.step(); }
    assert.equal(r.run('G.con'), null, 'the lab lays constellations');
    cases++;
  }

  console.log(`BREATH OK  ${cases} cases: levels ${from}-6 rest ${rest}s in every ${period}s with no new red, earlier levels and the lab never do, and threats return; a five-star constellation on every level's clock pays once when whole and fades when broken`);
}
