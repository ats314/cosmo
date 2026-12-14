/* Backgrounding must silence the pad for as long as the app is away, from
   every front-of-game state and from a live run, and only the player touching
   the game brings it back. Frames keep arriving throughout: a blurred desktop
   window and some Android WebViews never stop the loop. */
import assert from 'node:assert/strict';
import { flightSandbox } from './flight-sandbox.mjs';

const QUIET = 0.006;

export function verifyAwayAudio(source) {
  let cases = 0;
  const pad = rig => rig.run('BED.g.gain.value');
  const run = (rig, frames) => { for (let i = 0; i < frames; i++) rig.step(); };
  const tap = rig => {
    rig.run('pointerDown({pointerId:1,clientX:4,clientY:840,preventDefault(){}});' +
      'pointerUp({pointerId:1,clientX:4,clientY:840,preventDefault(){}})');
  };

  for (const [state, enter] of [['menu', 'enterMenu()'], ['levelsel', 'enterLevelSel()'], ['powersel', 'enterPowerSel()']]) {
    const rig = flightSandbox(source, 311);
    rig.run(`ensureAudio();${enter}`);
    run(rig, 30);
    assert.equal(rig.run('G.state'), state);
    assert(pad(rig) > QUIET, `${state}: the idle pad never came up, so its silence would prove nothing`);

    rig.run('runtimePause()');
    assert(pad(rig) <= QUIET, `${state}: backgrounding did not take the pad down`);
    run(rig, 600);
    assert(pad(rig) <= QUIET, `${state}: the pad returned behind a backgrounded app`);
    assert.equal(rig.run('G.state'), state, `${state}: backgrounding changed the screen`);

    /* The host's own return is a resize and nothing else. */
    rig.run('resize(390,844,1)');
    run(rig, 60);
    assert(pad(rig) <= QUIET, `${state}: the pad returned without the player touching the game`);

    rig.run('ensureAudio()');
    run(rig, 2);
    assert(pad(rig) > QUIET, `${state}: the pad stayed down after the player came back`);
    cases++;
  }

  {
    /* A real pointer event is a return, not only the function it calls. */
    const rig = flightSandbox(source, 311);
    rig.run('ensureAudio();enterMenu()');
    run(rig, 30);
    rig.run('runtimePause()');
    run(rig, 120);
    tap(rig);
    run(rig, 2);
    assert(pad(rig) > QUIET, 'a tap on the title screen did not bring the pad back');
    cases++;
  }

  {
    /* A live run pauses itself; the pad stays down through the pause panel and
       returns with play, after the count-in. */
    const rig = flightSandbox(source, 311);
    rig.run('ensureAudio();startGame();PAUSE.cool=0');
    run(rig, 60);
    assert.equal(rig.run('G.state'), 'playing');
    assert(pad(rig) > QUIET);
    rig.run('runtimePause()');
    assert.equal(rig.run('PAUSE.on'), true, 'backgrounding a live run did not pause it');
    run(rig, 600);
    assert(pad(rig) <= QUIET, 'the pad returned during a backgrounded pause');
    rig.run('runtimeResume()');
    assert.equal(rig.run('PAUSE.on'), false);
    run(rig, 60 * 5);
    assert(pad(rig) > QUIET, 'the pad never returned after a resumed run');
    cases++;
  }
  return cases;
}
