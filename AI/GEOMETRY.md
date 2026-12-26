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
the soccer ball or flags; there is no separate kick/capture API.

Objects use radius as collision mass. Non-overlapping circles do not collide;
strictly overlapping circles exchange momentum and are separated. Rectangular
walls reflect outward velocity components. Strategies cannot reliably predict
an exact stopping point from angle/power alone; use tolerances and test matches.

## Board sizes and caveats

Soccer variants and CTF: world field 1200 x 700, margin 200 each side, world
canvas extent 1600 x 1100. Default canvas pixels are 800 x 550. Player spawn
fractions are applied to the total world extent, not directly to field dimensions.

Sumo and Lava: ring radius 350, world extent 1100 x 1100 with margins 200. The
current constructors store the ring center using canvas dimensions, while
elimination uses world positions scaled around the canvas center. This inherited
coordinate inconsistency means the adapter's local vectors are finite but should
not be assumed to align perfectly with the visible arena at all scales. Do not
silently compensate with hard-coded canvas offsets in a strategy. Surface this
limitation if the requested behavior relies on exact ring-edge geometry.

Walled circular/elliptical collision methods are unfinished. Current ring games
use un-walled fields and remove players leaving the ring instead. Toroidal and
elliptical shapes exist but are not production-tested playable game contracts.
