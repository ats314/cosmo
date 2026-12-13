# Cosmo: awe, motion, release

Current direction, September 7–8, 2026. The original web game is the active
priority: a relaxed musical voyage through immense space, with wormhole
passages connecting distinct destinations. Progress should feel like discovery.
Keep room to breathe between skillful decisions and musical releases. The
owner's references emphasize violet/blue nebulae, monumental planets, and
flowing tunnel walls with light travelling past a distant aperture.

Level 1 is a compressed tour of all eight planets, starting close beside
Mercury and reaching a new encounter about every nine and a half seconds.
Mars presents a low horizon, Jupiter sweeps past in bands, Saturn fills the
view with rings, and Uranus has a tilted approach. The next levels visit a
stellar nursery, the galactic centre, Pelagic, Crystal Reach and Ember Sea.
These encounters fit the existing game's pace; their distances and sizes are
authored for play. See [the level mapping](levels.md).

Completed-level cards are resting places within that journey: the arena
recedes, the wormhole continues gently, and the next destination is named.
Upgrade selection has no timer. The player continues when ready. A small
route shows the existing level progression without creating new save records
or a permanent atlas. Wormholes appear only on completed-level resting cards
and disappear on the first frame of resumed play. They have no steering,
collectibles, challenge or independent progression. Reduced motion keeps a
static passage. This presentation pass preserves the tuned pressure curves
and existing music; further balance and musical work should evaluate stress
during actual play, particularly the later levels.

The sky remembers a run. Every star caught becomes a point of light, and the
result card is framed by the constellation that run drew: angle is where on
the orbit the star was caught, distance from the centre is when, brightness
is the multiplier it was caught at, tint is the level, and a line joins stars
caught in one unbroken streak. It is drawn from an observer outside the
simulation and the save; it holds one run and is not a record or an atlas.

The owner wants a striking premium
space arcade with clear movement and powerful earned releases. Earlier
playtest quotes remain evidence; an agent's chosen remedy is not a permanent
constraint. Six authored levels are a starting point, not an endless exam.

## Art and composition

A brilliant comet flies across an immense textured planet, luminous
atmosphere and sweeping rings, with deep colored nebula and stable stars
beyond. Give that celestial art room to breathe, particularly in portrait.
Worlds need distinctive composition, scale, materials and light.

The destination renderer uses procedural shader scenes: shaded
spheres, a ring plane and moons at different depths. Their flybys share the
game's supplied camera progress; the orbital game and HUD remain on their
existing canvas. This is depth within the scenery, not a conversion of
hazards or collision rules into a shared 3D world. Earth uses the owner's
supplied surface map, with procedural clouds, atmosphere and lighting.

Procedural worlds are the foundation: their planet, atmosphere, rings and
nebula respond to play while keeping routes and red hazards readable. The
24 original sprites have real transparency; the separate Earth map is an
opaque surface texture wrapped onto its sphere. Wisp, planet and ring
textures supply material detail within the living sky. The flyby overlay is
transparent around celestial bodies so this sky stays visible. Opaque
Gemini world plates have been removed from the manifest and public world
assets; their originals are archived outside the game as references. A baked
checkerboard is not alpha, and a marked background is not release artwork.
Internal provenance, dimensions and hashes live in docs/art/catalog.json.
Record the source and permitted use of every new asset. The procedural scene
also works when textures are unavailable.

### Light, and the stage inside it

The sky reaches the player at its authored brightness. The glow canvas is
additive light with honest coverage; it must never lay an opaque pane over
the scenery (an earlier build did, and every nebula and planet arrived at
under half its painted value). Check a real composited frame, not one layer.

Each destination is lit by one sun, and the tour makes its distance visible:
Mercury is nearly full and harsh, Earth half lit with city lights across its
night side, Saturn's rings cast a shadow on the globe and the globe casts one
back across the rings, and Neptune is a thin blue crescent with the Sun
reduced to the brightest star. Terminators are soft, atmospheres scatter
forward at the limb, oceans carry a specular glint, and night sides hold a
little ambient light so no world becomes a black hole in the frame. Jupiter
and Saturn share one jet-stream model; Mars has maria, a canyon scar and
polar caps; Pelagic is an ocean world with luminous shallows; Crystal Reach is
faceted from true cellular geometry; Ember Sea runs ridged lava rivers. The
stellar nursery is a lit gas wall with eroded pillars and a young cluster;
the galactic centre is a shadow inside a Doppler-bright disc with a lensed
arch. These are materials and light, not new mechanics.

The playfield is a stage inside that sky. Within the outer orbit both sky
layers dim, and warm or red scenery additionally loses its saturation toward
a cool neutral, easing back to full colour between 1.04 and 1.60 outer radii.
As Starfall charge builds, the stage's light lifts by up to 14 %, so earned
pressure is visible where the player is looking. Outside the stage a crimson
nebula stays crimson. Inside it, saturated gold
belongs to collectible stars and saturated red to threats, whatever the
destination's palette. This is how a vivid sky and the colour contracts
coexist; do not solve a readability problem by dimming the whole frame.

The comet disturbs persistent orbital currents. Long dust filaments retain
the travelled path briefly; a committed turn redirects them and a successful
hop bends their flow into the new lane. Share that movement across the dust,
nebula and atmosphere. Keep the central playfield clear and let the strongest
motion reach the surrounding space. A speculative tap that becomes a swipe
must not leave a false reversal behind. Freeze the currents on pause and
clear their history on retry.

The title is art-first: original lettering, a tactile launch interaction and
thumb-reachable secondary controls. Menu, level cards, upgrades and results
share its visual identity. Avoid a generic thin heading over stacked cards,
tiny gray instructions or essays. Keep the comet, collectible stars and
threats distinct during play.

## Calm and impact

Ordinary play has space and mystery. Each world's harmonic identity remains
audible while clean movement and earned powers open the arrangement.
Large moments coordinate music, material response and motion.
A small gain trim alone is not a meaningful musical transformation.

Let completed orbits build visible pressure in the planet's atmosphere and
rings together with the musical arrangement. The accepted Starfall direction
is currents opening outward as gold stars travel into the arena. The current
presentation traces the existing reward flights with gold wisps; it preserves
their emission coordinates, timing and contact positions. The visible flyby
sphere is independent of that gameplay anchor. Let the currents settle back
into ordinary play after the reward.

Powers reshape the same field: Magnet bends nearby streams toward the comet,
Scorch leaves a warm burning wake, and the black hole pulls surrounding
layers inward. Their forces should remain legible through motion, even with
audio muted. Coordinate them through shared gameplay state rather than
independent decorative oscillations.

Use scenePulse and sceneAccent to coordinate bounded visual responses.
Pickups keep their own identity; milestone orbits, Starfall, Nova and
Hypernova create stronger releases. A lower-priority event must not interrupt
a larger one. The black hole owns its scene until it closes. Reset event
state between runs, and let each material response settle before the next.

## Default effects baseline

No full-field white flashes, inverse death frames or shared beat-driven light
gain. Repeated collectible glints, rapid comet flicker and whole-orbit warning
pulses do not belong in ordinary play or earned releases. This is the default;
the player must not need a toggle to remove them.

Keep the universe alive through persistent currents, material flow, ring
deformation and visible forces. Let music coordinate that movement. Earned
rewards should do something: stars fly into the arena, Nova converts threats,
and pressure changes the planet's rings. Preserve steady glow and shaded
materials; communicate hazards through shape, position and actual warning
progress. Pause and result darkening remain clear state transitions. Reduced
motion is an additional movement preference, not the gate for this baseline.
See the [event-by-event effects audit](effects-audit.md) for sources and
replacement rationale.

Tap always turns and swipe always changes ring. Their short musical feedback
stays consistent; authored melody answers, fills and chorus changes happen
automatically. The retired tap-to-play melody, drum and echo sections must not
return as temporary demands on the player. Muted play communicates every
mechanic visually.

## Primary design references

Housemarque's official [Returnal VFX breakdown](https://housemarque.com/news/2021/9/15/returnal-vfx-breakdown)
describes gameplay forces affecting nearby particles and vegetation, and
persistent connected trails. [Juice It or Lose It](https://www.gdcvault.com/play/1016789/Juice-It-or-Lose),
by Martin Jonasson and Petri Purho at GDC Europe 2012, demonstrates how
responsive audiovisual feedback changes the feel of a simple game. These
are design references. Cosmo's orbital currents, shared orbit pressure and
corona-to-Starfall release are our application to this game's movement,
rewards and phone performance budget; they do not import those games' code,
assets or rendering architecture.

## Rewards have visible jobs

Three star-fed orbits earn Starfall, or two with EARLY STARFALL. It starts
automatically on the next musical beat when audio is available, immediately
otherwise. Red clears and three star waves arrive across about 9.23 seconds.
Collect them for double value. There is no countdown to land and no timing
exam. The collected stars and final score report explain the reward.

Shield protects a mistake. Slow-mo buys planning time. Nova opens space
through an expanding conversion front. Hypernova gives a short charge through
threats and a protected landing. Magnet visibly bends nearby stars into the
comet. Mirror collects and breaks red opposite the player. Scorch burns the
travelled route; Slipstream opens a safe arc when hopping. Star Trail offers
a route across rings. See powerups.md and MECHANICS.md for exact durations
and upgrade behavior.

The black hole is a voluntary wager. A fourth ring opens; settled inner-ring
residence charges a reward while gravity threatens position. At twelve
seconds gravity releases. Reach the outer ring before seventeen seconds to
receive the reward. Missing the exit loses it and one shield, or the run if
none remains. Other powers suspend and keep their remaining time. An already
running Starfall pauses its real waves and timer; it is not earned twice.

## Teaching and words

New players enter a safe playable introduction from Launch. A committed turn,
star contact, full orbit without turning and completed ring change advance
four short steps. Skip remains available; Learn to play reopens it.
Preserve existing swipe preferences; new players start with screen-relative
up/down swipes.

One message card owns instructions. Introduction and immediate escape guidance
outrank other lessons and announcements. Name an action and its visible result.
The black-hole guidance sits above the arena while its center shows charge or
escape time. Keep score and level progress in the header; show powers as
named countdowns and shields as a count. Retired band dots and ambiguous
resource diamonds do not return.

## Verification and growth

Run the required functional checks once integration is ready and inspect a
small real-browser sample for layout, input and rendering failures. The owner
leads broader playtesting and balance feedback. Automated metrics do not
establish whether an effect is exciting.

New levels, worlds, formations and powers are welcome when they add meaningful
decisions. Tests protect honest teaching, geometry and state behavior; they
must not fossilize an unfinished content schedule.
