# Geometry, movement, and physics

## Three spaces: never mix them

1. **World space:** object `x/y`, field bounds and velocities used by physics.
2. **Canvas space:** world positions times `game.scale` (usually 0.5, fullscreen 1).
   Canvas dimensions include margins. Never use canvas pixels for strategy targets.
3. **Strategy space:** local field coordinates supplied by the Player adapter.
   Rectangular fields subtract `field.x/y`. Curved fields use the bounding-box
   origin `(centerX-radiusX, centerY-radiusY)` (circle: the same radius on both axes).
   Away teams mirror x across field width/diameter; y is unchanged.

Local x grows toward the right and local y downward. Rectangular games place
home at the left and away at the right. Thus both teams see their own goal on the
local left, with forward toward increasing local x. Vectors' `angle` is already
relative to the observing player's orientation. Do not mirror it a second time.

## Angle contract (degrees)

Roller Derby, Crokinole and Volleyball are the exceptions: Roller Derby
angles follow the curve of the track ([contract](GAMES.md#roller-derby)),
Crokinole angles are measured from the hole
([contract](GAMES.md#crokinole)), and Volleyball angles are seen side-on with
gravity ([contract](GAMES.md#volleyball)). The rest of this section applies to
the other games.

| Angle | Relative direction |
| --- | --- |
| 0 | Forward |
| 90 | Up |
| -90 | Down |
| 180 or -180 | Backward |

`getVectorToPoint` returns `{ angle, distance, x, y }`. Distance is Euclidean
world distance (unchanged by mirroring); x/y are target coordinates in strategy
space. Convert a local coordinate target to a strategy angle with:

```javascript
const angle = Math.atan2(position.y - target.y, target.x - position.x) * 180 / Math.PI;
```

For the home team, the adapter uses physical angle `-angle`; for away it uses
`180 + angle`. Never feed radians into `execute`'s returned angle. At a coincident
target there is no unique direction. Returning zero power avoids arbitrary
movement only if consistent with the user's instructions; clarify a conflicting
requirement rather than silently changing the requested behavior.

## Power contract

Return `{ angle: finiteDegrees, power: finiteNumberFrom0To100 }`.
Current adapters clamp `power/10` to [0, 10]. Soccer multiplies each velocity
component by `MEDIUM / player.radius` (MEDIUM is 20). Sumo, Lava and CTF do not.
Zero power chooses no impulse; this is not an immediate brake on residual velocity.
Physics uses inertia, drag and object collisions. Contact is how players move
the soccer ball or take, pass and tag in Capture the Flag; there is no separate
kick/capture API.

Objects use radius as collision mass. Non-overlapping circles do not collide;
strictly overlapping circles exchange momentum and are separated. Rectangular
walls reflect outward velocity components. Strategies cannot reliably predict
an exact stopping point from angle/power alone; use tolerances and test matches.

## Board sizes and caveats

Soccer variants, CTF and King of the Hill: world field 1200 x 700, margin 200 each side, world
canvas extent 1600 x 1100. Default canvas pixels are 800 x 550. Player spawn
fractions are applied to the total world extent, not directly to field dimensions.

Crokinole: round board of radius 350 with a 50-wide gutter, world extent
1100 x 1100, margin 200, default canvas 550 x 550.

Volleyball: court 1000 x 600 with 100-unit margins; world extent 1200 x 800 and
default canvas 600 x 400. Observations use y up from the floor, unlike the
screen.

Laser Tag: field 900 x 600 with 100-unit margins; world extent 1100 x 800
and default canvas 550 x 400. Players bounce off maze walls and room edges.
The adapter exposes wall rectangles in field coordinates, mirrored in x for away.

Sumo and Lava: ring radius 350, world extent 1100 x 1100 with margins 200. The
current constructors store the ring center using canvas dimensions, while
elimination uses world positions scaled around the canvas center. This inherited
coordinate inconsistency means the adapter's local vectors are finite but should
not be assumed to align perfectly with the visible arena at all scales. Sumo's
adapter provides the radius, but not the actual center or scale. Read the
selected game's adapter, boundary checks and movement implementation, and map a
known physical point through both home and away observations before relying on
geometry. Do not silently compensate with hard-coded canvas offsets or guessed
angle inversions. If the observation contract cannot support the requested
guarantee, explain the limitation without changing the engine.

### Sumo case: observed coordinate and movement mismatch

The supplied Sumo handoff reports an earlier failed run and a later
strategy-only revision; these observations are not gameplay defaults. At the
default scale of 0.5, the 1100-by-1100 world has a 550-by-550 canvas. Sumo
stores its center as canvas `(275, 275)` beside a world radius of 350, while
the generic vector conversion uses those values as though they shared world
units. Elimination instead compares scaled world positions to the canvas
center. Under that contract the physical center maps to strategy coordinates
`(625, 625)` for home and `(75, 625)` for away, not `(350, 350)`. These are
diagnostic values for this setup, **not constants to copy into a strategy**.
The adapter executed the requested direction; the earlier calculation used the
wrong center, so flipping the angle would not address the cause.

In the reported failing run two hover players started about 199.5 world units
from the center and each chose three outward impulses at power 50; by their
third decisions they were about 335.2 and 326.9 units out and disappeared from
later decisions. A separate failing impulse replay crossed the ring without a
collision. An attacker continued making decisions but misjudged its distance
from the center and often chose very low power. Power is an impulse, not a
target distance; drag and collisions affect the resulting path.

The handoff describes a revision that inferred the center from the standard
symmetric opening formation and reused it across fresh instances through
constructor state. Its supplied home log had 86 decisions, no captured finish
or error, and inward opening impulses for the hover players. This is a snapshot,
not proof of a completed match or a direct hit. That technique depended on the
complete opening roster and separate side constructors in the direct runner;
it was not established for mid-match starts or a shared constructor. It is an
example of checking available observations, not a general prescription.

The handoff also reports 145 browser tests passing in an isolated worktree and
focused real-adapter scenarios on both sides at scales 0.5 and 1, including
opening motion, near-edge recovery, direct aim and 15-unit body clearance.
Short random-opponent checks retained all three strategy players through four
decisions on each side; they did not establish a direct hit or full match
outcome. Those results are not a claim about tests in this checkout.

Lava has a similar construction in the current source, but the supplied Sumo
case did not exercise Lava. Verify Lava's own adapter, holes and boundary
behavior independently rather than treating Sumo's observations as proof.
The Sumo case did not establish a standalone core-engine defect; do not infer
that the generic angle converter needs changing. Any game-engine correction
requires a separately authorized task.

Walled circular/elliptical collision methods are unfinished. Current ring games
use un-walled fields and remove players leaving the ring instead. Toroidal and
elliptical shapes exist but are not production-tested playable game contracts.
