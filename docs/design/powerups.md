# Power-ups

*The orbs, the draft, and why each tile has to do something.*

Part of the [Cosmo design record](../../README.md#where-everything-is).

---

Every one of these can be tried on demand from the title screen's POWERUP
TESTING bar — see [POWERUP TESTING](difficulty.md#powerup-testing). It exists because the
list below is gated: three are introduced on level 1, hypernova and slipstream
on level 2, Magnet and star trail on level 3, mirror on level 4, and scorch
on level 5. There are ten selectable orbs,
including the optional black-hole event. Level 6 is the current content
frontier; future levels may introduce further mechanics.

- **Shield** (green) — banked, up to 3 at first; the cap steps to 4 and 5 on
  the difficulty clock, and the crossing announces itself (BANK DEEPER).
  Taking a hit spends one automatically
  but knocks you off your orbit. Never more than three power-ups pass without
  a shield.
- **Slow-mo** (violet) - 6 seconds at 55% speed, or 9 with SLOW WORLD.
- **Nova** (white) - one expanding cascade converts the shards present at
  pickup into reachable stars on the player's lane. Converted walls become
  spaced necklaces. The visible front does the work; expiry does not silently
  erase threats that spawned after the blast. Its 0.95s grace covers the sweep.
- **Overcharge** — a full shield bank means you have been playing clean,
  and the streak pays (playtester-designed, near-verbatim): while shields
  are full, embers and on-beat taps pay DOUBLE, the pips ring gold, and
  every overflow shield is worth +50 ("OVERCHARGED") instead of a token
  +2. Reaching full announces it: "SHIELDS FULL — stars pay double" —
  stars, not "everything", because the orbit payout (the game's largest,
  up to 86) is untouched. The line waits until the red shard's lesson has
  landed on the device: announcing an economy nuance at fourteen seconds of
  a first-ever run, before the player knows what a shield is for, was the
  firehose's loudest sentence. The shimmer still marks the state either way.
- **Magnet** (white/violet horseshoe) - nearby stars visibly curve into the
  comet for 10 seconds, or 16 with LONG MAGNET. The field reaches 140 scale
  units and can collect from the current or an adjacent ring. Each captured
  star follows a 0.38-second curved flight toward the moving comet, then uses
  the normal star contact, combo and score path. Red hazards are unaffected.
  Captured stars finish their flight after the field expires. During a black
  hole both attraction and their lifetimes pause. There is no star or tap
  multiplier and no temporary instrument mode.
  `starVisualPos` is authoritative for contact, the crystal, bloom and route
  links; targeted smoke guards keep those passes aligned. Internal `spot`,
  `spotPlaced` and `stagelight` keys remain compatible with existing saves.
- **Hypernova** — the pink star (the playtest group asked for "a star in
  Mario", so it is one, drawn plainly — in `COL.hyper`'s magenta, `#ff4fd8`,
  because gold is the embers' colour and a sentence pointing at "the gold
  star" sent players hunting the most common object on screen). HYPERNOVA is
  its one name in every channel now — the lesson, the pickup popup, the say
  line, the HUD chip and the lab row — after shipping as "the pink star" in
  one channel and HYPERNOVA in the rest, renamed mid-encounter on its own
  guaranteed introduction. Sixteen beats of invincibility at
  nearly double speed: the kit doubles to sixteenths, the room floods
  magenta-white, and every red you plow through converts into a paying ember
  on your lane — fast contacts play an ascending sixteenth run, so carving
  through a full lane IS a melody. The speed eases in over a third of a
  second and back out over the final 1.4 seconds, with a short
  invulnerability grace after it fades, so the star never dumps you at
  double speed into an armed shard. Stars and tight taps pay double while it
  burns — the orbit payout, as everywhere, is untouched.

  **And the song gets a star tune**, which is what the playtest was really
  asking for. Doubling the kit is a *texture* change — the same song, busier.
  What a star does in the game everyone means by that comparison is melodic: a
  different tune arrives, instantly, and it is unmistakably the invincibility
  tune. So `STARRUN` is sixteen sixteenths that climb and wrap — four ascending
  four-note cells, each starting a degree higher than the last, so the line
  spirals upward and never resolves — restated every bar for as long as you are
  untouchable, over a driving eighth-note bass on the live chord's root, with
  the band's pad opening 1.22× underneath rather than stepping back.

  It is an **overlay, not a section**, and both halves of that are deliberate.
  The star already lifts the record into the chorus (hypernova is in the
  hot-play set) — but that lift can only land at a four-bar seam, and a seam
  can be most of a loop away against a star that lasts four bars, so a player
  could take the orb, hear nothing change, and have it expire before the
  section arrived. The one thing this moment cannot be is late. And a third
  *section* was not available: `applySect` is the only writer of `CH`/`ARP`,
  sections change only at a four-bar seam, and a star that swapped the harmony
  mid-bar would break the rule the payoff, rise, black hole and star dive
  exceptions exist to protect. An overlay adds a voice above whatever harmony
  is already playing, so it is immediate and cannot collide with anything.
  Written as pentatonic degrees 4–10 — an interval over the level's own tonic,
  never a frequency — so it transposes with the key and stays consonant against
  every chord in either section, and it sits above the band's degree-4 arp
  ceiling because it is the one voice meant to be *on top* of the arrangement.
  A black hole outranks it. `musiccheck.mjs` holds all of that: every degree
  sounded on every level, the density (2 voices in that register cold against
  66 with the star), silence through a black hole, and — the one that has
  shipped wrong twice in this file — that `bedTick` actually lifts the pad,
  because it is the only writer of `BED.g` and scheduling extra voices alone
  cannot make a band louder.

  **And the tail becomes the comet.** "A comet flying through orbit with a
  brilliant tail" is the other half of the ask, so during a star the ribbon
  stops being the groove's scoreboard and becomes the thing itself: five
  passes instead of three — a wide magenta bloom outside a hot gold body
  inside a white core, in the orb's own two colours rather than a new palette
  — 1.85× wider, and *longer*, because the per-sample decay eases off (the
  sample cap is only headroom; it was never the binding constraint, and saying
  otherwise would be a comment taking credit for a line that does nothing).
  Sparks shed off it unconditionally rather than waiting for a groove chain,
  in the star's colours, at a raised particle ceiling. Measured on a 390×844
  phone, ordinary run → hypernova, repeated across runs: **trail samples held
  29→53, arc length 143→428px (3.00×), widest point 15→28px (1.85×), filled
  area 5.31×.** Particles are quoted as a *range* — 4.3× to 11.5× the debris in
  the air — because a point read of `G.parts.length` is whatever the decay left
  standing on that frame, and the first version of this measurement disagreed
  with itself threefold and once reported the star shedding *less*. Averaged
  over a hundred frames it is proportional to spawn rate × lifetime, which is
  the number that means something; the spread is the game's unseeded
  `Math.random`, not the effect.

- **The Mirror** (blue) — a second comet, opposite you on your own ring,
  for sixteen beats, or 24 with LONG MIRROR. It gathers what it passes and
  shatters armed red on contact; it
  cannot be hurt and it does **not** protect you, so red on your own half of
  the ring is exactly as lethal as it ever was. Presence, not immunity — and
  on a circular board presence is the one thing no existing orb offers, since
  every other powerup changes what happens to *you* rather than how much of
  the ring is yours at once. Its angle is derived (`G.angle + π`) rather than
  integrated: a chaser that accumulates its own position drifts and needs a
  controller, and the magnetar died twice proving a first-order chase never
  arrives. **It pays but does not advance the combo** — the chain is the
  game's measure of the player's own hand, and a second collector feeding it
  would let an orb farm the one number that says how well you are playing.
  Contact uses the full arc travelled this frame and the player's effective
  ring during a hop, so fast movement cannot skip a target. Star-trail route
  stars remain for the player to chase.
  Named THE MIRROR, not THE TWIN (the working name), because TWIN SHARDS is a
  formation met at dl 18; ECHO was the other candidate and is a banned string
  that fails the build.
- **Scorch** (orange) — your wake burns. For eight seconds the arc of your
  own ring you have travelled stays lit behind you, and any red standing in it
  or arming into it is destroyed through the nova's own conversion path, so
  the lane you cleared pays you for clearing it. **A full lap makes a full lap
  safe; sitting still makes almost nothing safe** — that asymmetry is the whole
  design, and it is the saucer's problem answered from the reward side. The
  saucer prices camping by putting a threat behind a player who will not
  travel; scorch pays travelling by making distance covered literally the size
  of the benefit. Stored as 72 sectors per ring rather than a list of arcs
  (sectors cannot overlap or leak), painted from the previous angle to the
  current one because a per-frame point sample leaves gaps at 4.2 rad/s, and
  drawn *under* the shards so a red standing in fire is still read as a red.
  The wake lasts at least one orbit at the current speed, with a 2.6-second
  minimum measured in gameplay time. Slow motion therefore preserves the
  travelled wake, and it fades after the reward ends. DEEP BURN extends the
  active paint time from 8 to 13 seconds. Warm orange keeps red reserved for
  danger.
- **Slipstream** (cyan) - 12 seconds of rewarded ring changes, or 18 with
  LONG SLIPSTREAM. Each successful player hop converts non-saucer shards in
  a generous destination arc (0.72 radians either side of the landing angle)
  into stars on that destination ring. The landing gains 0.4s grace, at most
  once per 0.8s, so rapid hops cannot maintain immunity. An invalid swipe and
  black-hole gravity do not trigger it.
- **Star Trail** (gold) - nine marked bonus stars form a route ahead in the
  current travel direction, alternating between the current ring and an
  adjacent ring. They wait 16 seconds, or 24 with LONG STAR TRAIL. Each uses
  normal collection and combo scoring plus eight points; collecting in order
  is an invitation, not a requirement. A later pickup replaces the old route.
  Red stays on the board, so following the route is an active choice.
- **Black Hole** (violet-blue) - an optional dangerous event. During the
  first 12 seconds, ride the temporary fourth, innermost ring to bank charge:
  eight seconds of settled inner-ring travel fills it. Entry alone awards
  nothing. At ESCAPE, gravity releases; reach the outermost ring before the
  17-second deadline to cash out. Timeout loses the bank and one shield, or
  ends an unshielded ordinary run. The successful reward is
  `round((80 + 600*charge + 20*stars) / 1.5^min(3, shieldsSpent))`.
  Motion runs at 60% speed after the opening warp, density builds from 1.25
  to 2 times the ordinary budget, gravity pulls inward every four seconds
  before escape, and inner-ring stars pay double. Gravity warns before pulling
  and covers its forced arrival with short grace. No fresh threats spawn once
  ESCAPE opens. Closing removes entities from the temporary lane before its
  radius vanishes.

Black-hole entry suspends ordinary timed rewards and their collectors, wake,
and route stars through the closing warp. Remaining reward time resumes
afterward. Hard teaching also waits for an ordinary reward to finish rather
than consuming its duration under a near-frozen lesson. The spectacle has
one scene owner: pickups create brief sky responses, with the black hole
owning the scene and score bed while its challenge runs.

The musical orbs join the spawn rotation after the intro curriculum
(shield → slow-mo → nova) has run — once per RUN, on its own counter, so a
level boundary never replays it — each named by a first-encounter hint.
The guarantees are spread across the run now, one home level each: the
hypernova's first placement is guaranteed on level 2, Magnet's on
level 3, SLIPSTREAM follows hypernova on level 2, STAR TRAIL follows Magnet
on level 3, THE MIRROR arrives on level 4, and scorch on level 5, each once per run -
because at a 10% roll the marquee item was
optional content again (a 6000-point run met zero), which is the exact
disease the curriculum exists to cure. A run picked into a later start opens
with the earlier homes pre-spent, so a 1→6 climb meets each guarantee exactly
once, on its home level, and a level-5 start is not owed four marquee
placements in its first minute. The fallback roll behind the guarantees
respects the same level floors — shield, slow-mo and nova always, hypernova
and slipstream from level 2, Magnet and star trail from 3, mirror from 4,
and scorch from 5 - with
the shares renormalised proportionally. The shield-pity rule is unchanged:
never more than three placements without one. That rule is evaluated before
black-hole guarantees and rare rolls, so optional events cannot postpone it.

### Stronger by reach, not by length

The owner asked for stronger powers. Durations belong to the draft (SLOW
WORLD, LONG MAGNET, DEEP BURN and the rest say a number of seconds on the
tile), so the base orbs were strengthened in what they do per second instead:

| Dial | Was | Now |
|---|---|---|
| `MAGNET_RANGE` | 110 | 140 |
| `SLIP_ARC` (each side of the landing) | 0.48 rad | 0.72 rad |
| `STAR_ROUTE_BONUS` (per marked star) | +4 | +8 |
| Seconds between orbs, before the difficulty trim | 10-15 | 8-12 |

The six-second floor between orbs, the shield-pity rule, every guarantee and
every upgrade tile are unchanged. The magnet ring and the slipstream preview
arcs read the same constants, so what the player is shown is what the rule
does. These are untested by hand; they are the dials to turn after a playtest.

### Every power is recognisable with the sound off

Captured side by side in December 2026, eight of the ten powers produced the
same frame: the same comet on the same rings under a different sentence. The
presentation layer (`PFX`, `powerFxUnder` and `powerFxOver` in the runtime)
gives each one a pickup the eye cannot miss and a standing signature that
shows its actual rule.

**The pickup** is the same three beats for every orb, in the orb's colour: its
light gathers into the comet, two runners race the ring from the pickup point
and meet on the far side, and an open contour crosses the arena while sparks
leave the comet. A shield's plates close around the comet instead; a spent
shield's six plates fly apart.

**The standing signature** is the rule, drawn:

| Power | What the arena does |
|---|---|
| Slow-mo | The comet drags five echoes of itself; dashed violet rings sink slowly toward the centre |
| Magnet | A dashed circle marks the field's true 110-unit reach, with field lines flowing inward |
| Hypernova | Dashes stream along the lane in the direction of travel; a bow wave stands ahead of the comet |
| Mirror | A dashed line through the centre joins the comet to its reflection |
| Scorch | Embers rise from the sectors of the wake that are actually burning |
| Slipstream | The arc a hop would clear rides on each neighbouring ring at the rule's own 0.72-radian half-width |
| Star Trail | The route flows toward its far end and the next star wears a reticle |
| Nova | The conversion front gains a soft band and an inner echo at its exact radius |

The comet wears one steady halo in the colour of the power that most changes
it (hypernova, then scorch, mirror, magnet, slipstream, slow-mo).

**The three verbs answer back** through the same layer. A star caught closes
a gold ring into the comet, larger with the chain, and sheds sparks behind it;
a rung climbed from x3 opens one ring outward. A committed turn parts bars
across the lane, further on the new heading; a speculative turn that rolls
back into a swipe leaves nothing. A ring change draws its path as a ribbon and
brackets the landing on the lane joined.

**A power's name no longer takes the centre.** Its card sat over the inner
rings for three seconds after every pickup. It is now a compact strip under
the arena, falling back to the centre only where that gap cannot hold it.

The layer is an observer. It notices a grant because a timer or count the
simulation already keeps went up; it writes nothing into `G`, draws from its
own random stream and makes no sound. `tools/lib/power-fx.mjs` holds that:
every grant produces exactly one surge, ends, and leaves state, RNG, save and
audio schedule untouched, in normal and reduced motion. Nothing in it is a
flash — every mark is an open contour or a moving line with a job, per the
[effects baseline](direction.md#default-effects-baseline). Reduced motion keeps
the static marks and drops the travelling ones.

### THE BASS BOMB IS REMOVED

Owner's call, after a full review of the seven
orbs. The review's finding made the case: the orb's entire named
identity — "drops the low end" — lived in the audio channel, and its visual
tell (the subwoofer cone slamming on the beat) rode `G.beat`, which only moves
when the audio scheduler feeds it, so for a muted player the sprite sat
motionless and the pickup was a cyan flash. What remained with sound off was
strictly a weaker nova: the same `novaConvert` pipeline over a third of the
board instead of all of it, with no invulnerability, at the same rotation odds.
Its clear region — a ±60° wedge across every ring — was never drawn, so the
`LONG FUSE` upgrade widened an invisible number. Two orbs occupying one job,
one of them inferior and illegible, is one orb too many; the nova keeps the
job. `LONG FUSE` goes with it — leaving seven upgrade tiles at the time;
`LONG MIRROR` and `DEEP BURN` later brought it to nine; LONG SLIPSTREAM and
LONG STAR TRAIL now bring it to eleven. The bomb's
0.15 share of the spawn roll is redistributed proportionally across the
remaining five — the magnetar's precedent, both times: removal changes what
can appear, not how often the others appear relative to each other. The
mirror and scorch joined by the same rule run in reverse: the five existing
orbs keep their ratios exactly and the two new ones take a flat share off
the top.

### The draft cannot run dry

Eleven tiles, three offered at each of the five current level boundaries.
The original nine-tile pool had fifteen offered slots, which is the
arithmetic that broke the old rule.
`rollOffer` used to burn every tile it had ever *offered*, taken or not;
harmless when three levels meant two draws, but over five draws it left the
level-5 and level-6 cards drawing from an empty pool, so the two levels added
most recently were the two the draft skipped. TAKEN upgrades still never
repeat — a pick is spent — but a DECLINED tile may return once the fresh pool
runs thin, so early draws stay as varied as they ever were and the late cards
are never blank. LONG SLIPSTREAM enters on the level-2 card, LONG STAR TRAIL
on level 3, so a player is not offered an upgrade to an unavailable orb.

### Retired Spotlight: historical rendering and scoring correction

Spotlight was replaced by Magnet after the owner found its stage metaphor
confusing and its reward uninteresting. This section records the retired
implementation and its regressions; the Magnet contract above is current.

The earlier review found the
spotlight's active state changed zero arena pixels for its whole nine-to-
fourteen seconds: the entire inventory was an audio mix move (instrument
×1.5, pad to 0.8 — about −1.9dB on one layer, at the edge of a phone
speaker's JND) plus a text chip that only drew on tall viewports, and the
one universal effect — stars paying double — printed the UNDOUBLED number
in its popup. The owner's brief asked for an actual spotlight, so it has
one in that pass: the house dimmed under the arena (the drum break's own veil at
0.22 against its 0.30 — every gameplay object draws above it, because a
dimmed board would be a difficulty change and a dimmed sky is staging), a
followspot beam and a pool of light track the comet (beam 0.09 flat/0.15
at beat peak at the comet, pool centre 0.14/0.22 — flat terms first, so
the state reads with the sound off, where `G.beat` never moves), and a
violet timer ring around the comet empties clockwise, blinking through
the last 1.5s — the hypernova's playtest lesson applied before a second
playtester had to teach it. The claim is true now too: the tight-tap
garnish doubles (16 against the standing states' 8), and the ×2 composes
with a payoff section rather than being outranked by it — during a section
a tight tap pays 8·secMult·2, because the section branch used to win
outright and a lit "SPOTLIGHT ×2" chip spent the overlap paying half what
the same tap paid seconds earlier. Every ember
popup prints what the score actually paid — a fix that repairs the same
lie for overdrive, hypernova and overcharge, which had all been adding
2× while printing 1×. The lesson rewords to what is countable: "the
light is on you: stars and taps pay double." Two honest shapes only: stopping just short of a shard on
your own ring (the reverse that saved you), and sweeping past a shard on the
ring you just left mid-hop (the hop that saved you). Either pays +3, a white
spark, a breath of heat and a tick of build — passing shards on other rings
in ordinary travel earns nothing, because a graze has to be a dodge or the
spark means nothing. The spark is white-blue: red stays death's alone.

### The text speaks in starlight

The playtest called the UI type "plain
and boring," and it was: flat white system sans. Headline and guidance
text now draws in the game's own light — a vertical starlight gradient
over a soft glow underlay (four offset passes; shadowBlur stays banned
per-frame; gradients are cached per style so none is built twice). The
title, tap prompts, level cards, banners, countdown, announcements,
finale instructions and teaching hints all carry it; persistent HUD lines
stay lean so the moments keep their contrast.

### Audio is optional, everywhere

The menu says it plainly: best with
sound on — never required. Muted play keeps every mechanic whole: the beat
rides the pulsing ring, the drop counts down in numerals, the break dims
the room, and the finale reads entirely by eye — every call note RIPPLES
its mark as the band plays it, and in the answer half each mark SWELLS as
the sweep bears down on it, so the tap moment is visible before it is
audible. And if WebAudio itself never comes up (a blocked context, an
ancient browser), the duet is skipped and the level completes at its
plain finish line the way it always used to — nothing about progression
ever requires a speaker.

### The finale: the star dive

The level's closing melody appears
physically — eleven stars in a tight spiral, four outer, four mid, three
inner. ONE STAR BURNS AT A TIME (playtester: "are you supposed to be
getting the stars in a certain order?" — he couldn't tell, because eleven
equally bright stars answer nothing): the constellation waits as dim
seeds, only the NEXT star burns full-size with the guide line running to
it and a fainter second segment showing the one after, and the moment a
star is taken the next visibly IGNITES with a ripple — chase-this-then-
that, read at a glance, no caption. Any star still collects out of order;
the sequence is the melody's phrasing, never a rule that punishes. The
banner says the rest: "chase the brightest star — quick chains pay
double." Gathering it is a RUSH, not a stroll (the fun pass, after the
owner's "just not that fun"): every star collected speeds the comet ~6%
and opens
the music's filter, the kit fills in as the melody comes home, and quick
consecutive pickups CHAIN for double. Each star plays the next note of a
cadence descending to the root; the core visibly wakes and the sky gilds.
The ending is always the player's own act: a dim sun-seed waits on the
inner ring and only BLOOMS — riser, gold ripple, white-gold and
unmistakable — once the melody is nearly home (or late enough that it
must). Dive into the bloomed sun to land the full chord and the braam:
all eleven gathered pays PERFECT ENDING +200, otherwise LEVEL COMPLETE
+100, and a 50-second timeout completes the level regardless. Both verbs,
zero words, and nothing ends until you choose it.
**`did_hop` is the one to watch first.** The hop is the unfamiliar half of the
control scheme, and a run ending with it false is a run where the player never
used half the game. Read against `misread_rate`: false with unresolved swipes
means the input was misread; false with no swipes at all means the lesson was
missed. Those are opposite problems and no amount of level naming or content
pacing fixes either.

The interesting field is **`misread_rate`**. Every swipe begins as a tap, so
the input layer reverses speculatively and rolls back once your finger
travels. That is invisible when it works. `GEST` counts where each gesture
actually resolves:

| | |
|---|---|
| `tap` | lifted without travelling — reverse, as intended |
| `swipe` | radial intent clear mid-drag — hop, as intended |
| `lateSwipe` | only resolved at lift — worked, but it was close |
| `unresolved` | swiped and got nothing. **The misread.** |

Counted at the resolution sites, deliberately *not* inside `bump()` — that
also fires when a swipe hits the outermost or innermost ring, which is the
game answering correctly rather than failing to understand. Conflating the
two would make the metric useless.

Expect ad blockers to eat a fair share of events. Ratios like `misread_rate`
and run-4 retention survive that; absolute player counts do not.
