/* The power presentation layer is an observer: it must notice every grant,
   draw from its own random stream, and leave the simulation exactly as it
   found it. Whether it looks good is the owner's call, not this file's. */
import assert from 'node:assert/strict';
import { flightSandbox } from './flight-sandbox.mjs';

const GRANTS = [
  ['slow-mo', 'G.slow=6;G.slowD=6'],
  ['magnet', 'G.spot=10;G.spotD=10'],
  ['hypernova', 'G.hyper=5;G.hyperD=5;G.hyperGlow=1'],
  ['mirror', 'G.mirror=6;G.mirrorD=6;G.mirrorA=G.angle+Math.PI'],
  ['scorch', 'G.scorch=8;G.scorchD=8'],
  ['slipstream', 'G.slip=12;G.slipD=12'],
  ['nova', 'G.novas.push({x:cx,y:cy,r:30,life:1})'],
  ['shield gained', 'G.shields=Math.min(2,G.shields)+1'],
  ['shield spent', 'G.shields=Math.max(1,G.shields)-1'],
  ['star trail', 'layStarTrail()'],
];

export function verifyPowerFx(source) {
  let cases = 0;
  for (const reducedMotion of [false, true]) {
    for (const [name, grant] of GRANTS) {
      const rig = flightSandbox(source, 311, { reducedMotion });
      rig.run('ensureAudio();startGame();G.nRings=3;G.ringI=1;G.hopFromI=1;G.hopP=1;G.shields=2');
      for (let i = 0; i < 20; i++) { rig.step(); rig.render(); }
      assert.equal(rig.run('PFX.surges.length'), 0, `${name}: a surge with nothing granted`);
      rig.run(grant);
      const before = rig.fingerprint();
      rig.render();
      assert.deepEqual(rig.fingerprint(), before,
        `${name}: presenting a power changed game state, the gameplay random stream, the save or the audio schedule`);
      assert.equal(rig.run('PFX.surges.length'), 1, `${name}: the grant produced no pickup surge`);
      /* It runs its course and clears; a standing power does not re-fire it. */
      for (let i = 0; i < 90; i++) { rig.step(); rig.render(); }
      assert.equal(rig.run('PFX.surges.length'), 0, `${name}: the surge never ended or fired again`);
      rig.run('enterMenu()'); rig.render();
      assert.equal(rig.run('PFX.surges.length+PFX.bits.length'), 0, `${name}: effects outlived the run`);
      cases++;
    }
  }
  /* The three verbs: each real action leaves exactly its own mark. */
  for (const [name, act, mark] of [
    ['a committed turn', 'reverse()', 'PFX.turns.length'],
    ['a ring change', 'hop(1)', 'PFX.hop?1:0'],
    ['a star caught', 'G.embers++;G.combo=2', 'PFX.pings.length'],
  ]) {
    /* The game's own drawing legitimately moves state on these actions, so
       the claim is comparative: a twin with the layer switched off must end
       up identical. */
    const rig = flightSandbox(source, 311), bare = flightSandbox(source, 311);
    bare.run('powerFxUnder=function(){};powerFxOver=function(){}');
    for (const r of [rig, bare]) {
      r.run('ensureAudio();startGame();G.nRings=3;G.ringI=1;G.hopFromI=1;G.hopP=1');
      for (let i = 0; i < 20; i++) { r.step(); r.render(); }
    }
    assert.equal(rig.run(mark), 0, `${name}: marked before it happened`);
    for (const r of [rig, bare]) { r.run(act); r.render(); }
    assert.deepEqual(rig.fingerprint(), bare.fingerprint(), `${name}: its mark changed game state, RNG, save or audio`);
    assert.equal(rig.run(mark), 1, `${name}: left no mark`);
    for (let i = 0; i < 60; i++) { rig.step(); rig.render(); }
    assert.equal(rig.run('PFX.turns.length+PFX.pings.length+(PFX.hop?1:0)+(PFX.hopTrail?1:0)'), 0, `${name}: its mark never cleared`);
    cases++;
  }
  /* A swipe that began as a tap rolls its turn back; that must leave nothing. */
  {
    const rig = flightSandbox(source, 311);
    rig.run('ensureAudio();startGame();G.nRings=3;G.ringI=1;G.hopFromI=1;G.hopP=1');
    for (let i = 0; i < 20; i++) { rig.step(); rig.render(); }
    rig.run('reverse(true)'); rig.render();
    assert.equal(rig.run('PFX.turns.length'), 0, 'a speculative turn was marked before it committed');
    cases++;
  }
  return cases;
}
