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

  console.log(`BREATH OK  ${cases} cases: levels ${from}-6 rest ${rest}s in every ${period}s with no new red, earlier levels and the lab never do, and threats return`);
}
