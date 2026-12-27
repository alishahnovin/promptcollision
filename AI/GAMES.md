# Current game contracts

All games currently spawn three players per team. IDs originate from object
keys and are **strings**. Use `String(id)` or string comparisons, not strict
comparisons to numeric IDs. Array order does not define roles.

All execute results are `{ angle, power }` with the contract in GEOMETRY.md.
All teammate/opponent arrays exclude the executing player from its own team and
contain relative vectors, not live Player objects. After elimination, counts vary.

## Soccer

- Base: `SoccerStrategy`; adapter: `js/Soccer/SoccerPlayer.js`.
- IDs: `"-1"`, `"0"`, `"1"`.
- Field: `{ width, height }`; position: `{ x, y }`.
- State: `id, position, field, teamMates, otherTeam, ball, ownGoal, otherGoal,
  ownScore, otherScore`.
- Each player vector also contains `ball: { angle, distance }` from that player's
  perspective. It is not the executing player's ball angle.
- `ball` is a full relative vector. Goals contain `topPost` and `bottomPost`
  full relative vectors; their midpoint is useful for guarding/aiming.
- Win: three goals; timeout 90 seconds chooses score leader or a draw.
- Radii: player MEDIUM (20), ball 10; drag 1.025. A goal before match point resets
  positions. Goals use the ball's contact with a net, not an explicit shot action.

## Soccer Chess

- Base: `SoccerStrategy`; adapter: `SoccerChessPlayer`.
- Same observation and physics as Soccer.
- Team turns alternate, home first; inactive players do not execute their strategy.
- Timeout 180 seconds. Do not encode your own team-turn scheduler in the strategy.

## Soccer SML

- Base: `SoccerSMLStrategy`; adapter: `SoccerSMLPlayer`.
- Same observation, scoring and IDs as Soccer.
- Call `this.initSize(SMALL)`, `this.initSize(MEDIUM)`, or `this.initSize(LARGE)`
  in execute (12, 20, 40). The game reads size during initial strategy calls and
  assigns player radius. Select by ID so role sizes are deterministic.
- Movement later scales by `20/radius`. Larger players have more collision mass
  but lower speed. The constructor's first impulse precedes radius assignment;
  do not expect the first impulse to already use the chosen size.
- Instance size and state do not persist across later newly created strategies.

## Capture the Flag

- Base: `CaptureTheFlagStrategy`; adapter: `CaptureTheFlagPlayer`.
- IDs: `"-1"`, `"0"`, `"1"`; field `{ width, height }`.
- State: `id, position, field, teamMates, otherTeam, ownFlag, otherFlag,
  ownScore, otherScore`.
- Player vectors also contain `ownFlag`/`otherFlag` with angle/distance from
  that other player's perspective. Top-level flags are full relative vectors.
- Flags are physical circles (radius 10); players radius 20. Push the opponent's
  flag into your own team's region to score. Flags are not carried inventory.
- Win: three captures; timeout 90 seconds chooses leader or draw. Positions
  reset after non-final points.

## Sumo

- Base: `SumoStrategy`; adapter: `SumoPlayer`.
- IDs: `"1"`, `"2"`, `"3"`; field `{ radius }`.
- State: `id, position, field, teamMates, otherTeam`.
- Circle radius 350, player radius 20, drag 1.075.
- No wall bounce. Players whose centers leave the ring are removed from team,
  player and object collections. Win when the other team has no players.
- A timer duration of 90 exists, but current Sumo game conditions do not implement
  timeout scoring. Simultaneous team elimination currently favors away.
- Read the [curved-field coordinate caveat and Sumo case](GEOMETRY.md#sumo-case-observed-coordinate-and-movement-mismatch).

## Floor is Lava

- Base: `FloorIsLavaStrategy`; adapter: `FloorIsLavaPlayer`.
- IDs: `"1"`, `"2"`, `"3"`; field `{ radius }`.
- State: `id, position, field, teamMates, otherTeam, holes`.
- Holes are full relative vectors plus `radius`. New holes are added each
  nextMove, with integer radius 25 through 49; player radius 20, drag 1.075.
- Leave the ring or overlap a hole and the player is removed. Exact circle
  tangency is not overlap. Win when the other team has no players; simultaneous
  elimination currently favors away. No timed match end is implemented.
- Read the [curved-field coordinate caveat](GEOMETRY.md#board-sizes-and-caveats);
  the Sumo case has not established Lava behavior. Do not claim obstacle
  avoidance is guaranteed by a single angle or by ignoring player radius.
