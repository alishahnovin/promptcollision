# Current game contracts

All games spawn three players per team except Crokinole, which has five. IDs originate from object
keys and are **strings**. Use `String(id)` or string comparisons, not strict
comparisons to numeric IDs. Array order does not define roles.

All execute results include `{ angle, power }` with the contract in GEOMETRY.md.
All teammate/opponent arrays exclude the executing player from its own team and
contain relative vectors, not live Player objects. After elimination, counts vary.

## Volleyball

- Base: `VolleyballStrategy`; adapter: `js/Volleyball/VolleyballPlayer.js`.
- IDs `"1"` (nearest own back wall) to `"3"` (nearest the net) at the start of
  each serve. Field `{ width, height, netX, netHeight, gravity, playerRadius,
  ballRadius, maxJumpSpeed }` (1000, 600, 500, 450, 0.12, 20, 22, 9).
- State: `id, position, field, ball, teamMates, otherTeam, ownScore, otherScore,
  ownRounds, otherRounds, isServing`. Scores are points in the current round.
- Coordinates are team-relative and side-on: x from your own back wall (net at
  500), y **up** from the floor. `ball` adds `vx, vy` (positive toward the
  opponent and upward). Vectors add `angle` and `distance` from the executing
  player.
- Angle 0 is toward the net, 90 straight up, 180 toward your back wall. Negative
  angles are flattened to 0 (down to -90) or 180 (below -90).
- Jump speed is `power / 100 * 9` per tick; each tick a player moves by its
  velocity, then gravity reduces the upward speed by 0.12. A jump whose upward
  speed is under 1 slides along the floor instead (velocity divided by 1.05).
  Players land and stop; they bounce off their back wall and the net, cannot
  clear it, and pass through each other.
- Real time, with no turns or pauses. `execute` is called for a player on every
  tick (about 10 ms) that it is on the floor, and its jump starts at once.
  Airborne (or still sliding) players are not called and cannot steer. Return
  power 0 to wait. Keep `execute` cheap.
- After a point the ball rests for a second while airborne players land; no
  strategies are called until the next serve.
- The runner logs and counts a Volleyball decision only when a player's angle or
  power changes.
- A new contact sends the ball along the player's chosen angle at speed
  `6 + 6 * power / 100`, replacing its velocity. This applies to standing players
  too. The ball must separate before the same player can hit it again. There is
  no touch limit.
- The ball moves under the same gravity and bounces off walls, ceiling and the
  net (top at y 450). It scores when it lands, for the team on the other side.
  A rally of 6000 ticks goes against the side holding the ball.
- Each serve resets the players and drops the ball from y 450, at x one third of
  the court from the server's back wall. Away serves five, then home five. After
  ten serves the higher score takes the round; at 5-5 away serves one more.
  First to two rounds wins.
- The `RandomVolleyball` baseline stands still for the other side's ball.
  Otherwise it hops back to get behind the ball, or jumps up and forward, with
  random angle and power in those ranges. It does not predict the ball's path.
- Bundled `justBumpItOver` jumps to meet the ball from behind when a single jump
  can reach it, and otherwise stands still.

## Laser Tag

- Base: `LaserTagStrategy`; adapter: `js/LaserTag/LaserTagPlayer.js`.
- IDs `"1"`, `"2"`, `"3"`; field `{ width, height, playerRadius }` (900 x
  600, radius 12). State: `id, position, field, walls, teamMates, otherTeam,
  ownScore, otherScore`. Player vectors include `id, angle, distance, x, y`.
- `walls` are rectangles `{ x, y, width, height }` in field-relative coordinates.
  Away observations mirror x, including wall rectangles; y stays unchanged.
  Angles follow the normal team-relative convention. Outer field edges are walls.
  Every player receives the complete interior wall list on every decision, as
  detached copies. Use `position`, `field.width/height` and `field.playerRadius`
  with these rectangles to plan clearance around obstacles and room boundaries.
- Players bounce off maze walls and room edges, reflecting the blocked velocity
  component while drag (velocity divided by 1.06 each tick) slows them down.
- Movement arrows stay visible for 800 ms after each decision before players move.
- Return optional `blastLaser: true` and finite `blastAngle` to fire once after
  all movement from that decision stops. After an 800 ms pause, simultaneous
  yellow beams appear for 800 ms. Hit players are removed and their translucent
  outlines remain until the round ends; beams disappear for another 800 ms
  before the next decision. Angles use the same convention as movement. The
  first wall or player stops each beam, including teammates. Invalid laser
  commands are errors.
- Each team has three players. Eliminate the opposing team to win a round. After
  120 seconds the team with more survivors wins; equal survivors or simultaneous
  elimination replay the round. A timeout during a turn is resolved after its
  shot animation. First to two round wins takes the match. The
  randomly generated 8-by-4 connected maze has sixteen interior walls and five
  independent loops. Each new round or tied replay generates a fresh maze and
  resets all players; the map stays fixed between turns within a round.
- Bundled `AimAtOpponents` shoots at the nearest opponent with a clear line past
  walls and teammates, staying still while aiming. With no clear shot it moves
  randomly without firing. It uses current positions, not prediction of where
  opponents will finish moving, and is not a full maze-navigation strategy.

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
- IDs: `"-1"`, `"0"`, `"1"`; field `{ width, height, endZone }`.
- State: `id, position, field, teamMates, otherTeam, ownFlag, otherFlag,
  hasFlag, ownScore, otherScore`.
- Player vectors also contain `ownFlag`/`otherFlag` with angle/distance from
  that other player's perspective, plus `hasFlag` and `roundsOut` (above 0 while
  captured; such a player is outside the field). Top-level flags are full
  relative vectors plus `carried`. `hasFlag` means this player is the carrier.
- Flags are not physical objects. Each sits halfway up its own end, 15 units in
  from the line. Touching the enemy flag picks it up; only one player holds it,
  and it moves with the holder. A carrier's flag vector has distance 0.
- A new bump between teammates passes a carried flag to the other player.
- Each end has a full-height end zone one player wide (`field.endZone`, 40). The
  carrier scores when its center enters its own end zone (`position.x < 40`).
- An opposing bump captures a player whose center is on the opposing half (both,
  if both are). A captured carrier's flag returns to its spot. The player waits
  outside the field for three rounds (turns), then returns at the center of its
  half, shifted if occupied, and moves that round. Players have radius 20.
- Win: three points; timeout 90 seconds chooses leader or draw. Positions, flags
  and captures reset after non-final points.

## King of the Hill

- Base: `KingOfTheHillStrategy`; adapter: `KingOfTheHillPlayer`.
- IDs: `"-1"`, `"0"`, `"1"`; field `{ width, height }` (1200 x 700, walled).
  Angles, spawns, radius 20 and drag 1.025 match Capture the Flag.
- State: `id, position, field, teamMates, otherTeam, crown, isKing, ownTime,
  otherTime`. Times are seconds of crown possession.
- Player vectors also contain `crown: { angle, distance }` from that other
  player's perspective, plus `isKing`. The top-level `crown` is a full relative
  vector plus `held`. A king's own crown vector has distance 0.
- The crown (radius 20, not a physical object) starts in the center. The first
  player touching it becomes king and it moves with them. Exact ties are random.
- Any new bump with the king takes the crown, teammates included. The two must
  separate before that contact can pass it again. It never returns to the center.
- A team's time counts whenever one of its players is king, including the pause
  between turns.
- Win: after 90 seconds the longer total wins; equal totals draw.

## Crokinole

- Base: `CrokinoleStrategy`; adapter: `CrokinolePlayer`.
- Five pieces per team, IDs `"1"` to `"5"`; field
  `{ radius, holeRadius, pieceRadius, pegRadius }` (350, 28, 20, 8).
- State: `id, position, field, hole, pegs, teamMates, otherTeam, ownScore,
  otherScore`. Scores count sunk pieces. Removed pieces leave the lists.
- Angle 0 aims at the hole from the executing piece, 90 is left, -90 right,
  180 away. Angles are not mirrored.
- `hole` and `pegs` are full relative vectors. Player vectors add `id` and
  `holeDistance`, with angle measured from the executing piece.
- `position` and vector `x/y` are measured from the top-left of the board's
  bounding box (hole at 350, 350), turned 180 degrees for away. Both teams see
  the same opening, and peg list order turns with the board.
- All pieces shoot together each turn. Drag 1.065; travel is about 1.6 times
  power before any collision, so power 100 covers half the distance from the
  opening edge to the hole.
- Pieces start alternating around the edge, touching the gutter (330 from the
  hole). The 8 pegs never move and sit 115 from the hole.
- A piece sinks, scoring for its own team, when its center is inside the hole at
  speed 3 or less; faster pieces skip over. A piece whose center passes radius
  350 falls into the gutter. Either way it leaves the board.
- The match ends when a team can no longer catch up, no pieces remain, or after
  90 seconds. Most sunk wins; equal counts draw.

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

## Roller Derby

- Base: `RollerDerbyStrategy`; adapter: `RollerDerbyPlayer`; field:
  `RollerDerbyField` (all in `js/RollerDerby/`).
- IDs: `"1"`, `"2"`, `"3"`, ordered front to back on the starting grid.
- Rink track (a rounded rectangle with the center removed): 1200 x 700, track
  width 200, outer wall corner radius 280, inner wall corner radius 80, player
  radius 20, drag 1.025. Both walls rebound players. Teams race the same way,
  counter-clockwise on screen. A lap along the middle of the track is about 2691.
- Start: a 3-deep, 2-lane checkerboard behind the dashed line at the bottom
  center. Home has two inner-lane spots (IDs 1 and 3); away has one (ID 2).
- **Angles are relative to the track, not to screen axes or team mirroring:** 0 is
  forward along the track at the player's position, 180 backward, 90 toward the
  inner wall, -90 toward the outer wall. There is no away-team mirroring.
- State: `id, position, field, teamMates, otherTeam, closest, furthest, leader`.
  `field` is `{ width, height, innerRadius, outerRadius, length, playerRadius }`,
  where the radii are the wall corner radii. `position` is
  `{ x, y, progress, lane }`: x/y from the top-left of the rink's bounding box,
  progress in laps (negative behind the line, 1 finishes), lane 0 (inner wall) to
  1 (outer wall).
- Every other player is `{ id, isTeamMate, angle, distance, x, y, progress, lane }`.
  `closest`/`furthest` are by straight-line distance and `leader` by progress;
  all three consider both teams and exclude the executing player. A straight line
  to a player around a corner can be blocked by the inner wall.
- Win: first player whose center completes a full lap and crosses the line.
  Skating backwards over the line does not count. Timeout 180 seconds is a draw.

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
