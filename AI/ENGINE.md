# Engine architecture and lifecycle

## Source map

| Path | Responsibility |
| --- | --- |
| `codecollision.html`, `js/bootstrap.js` | Original launcher and ordered script loading |
| `js/CodeCollision.js` | Game registry, launch wizard, strategy loading, match/tournament UI |
| `js/GameInfo.js` | Player-facing description, objective and rules for each game |
| `index.html`, `js/starter.js` | Prompt launch wizard and starter prompt |
| `js/Editor.js` | Class-body editing, test matches, full-class export |
| `js/Generics/Game.js` | Canvas, teams, tick loop, collisions, next moves |
| `js/Generics/GameObject.js` | Position, velocity, drag, collision, point vectors |
| `js/Generics/Field.js` | Rectangular and curved field shapes |
| `js/Generics/Player.js` | Minimal base Player and SMALL/MEDIUM/LARGE constants |
| `js/Generics/Team.js` | Score and player/strategy ownership |
| `js/Generics/Strategy.js` | Base execute and one-time instance size initialization |
| `js/Generics/Timer.js` | 10 ms scheduling, elapsed seconds, timeout state |
| `js/<Game>/` | Game rules, player-to-strategy adapters, registration |
| `strategies/<Game>/` | Full, loadable strategy classes |
| `tests/` | Dependency-free browser tests |

## How a match operates

1. Select a game. Its `init.js` loads dependencies and its Game class registers
   metadata via `CodeCollision.RegisterGameLoaded`.
2. Load full strategy classes. `CodeCollision.Register(this)` accepts subclasses
   of the selected game's base strategy. Select the game before loading strategies.
3. The match creates a Game with home/away strategy constructors and the registered
   player/team types. Teams create their players and add them to `game.players`
   and `game.objects`. Away players are mirrored.
4. Game start creates a Timer and resets objects to their initial positions.
5. Each active tick checks game conditions, pairwise collisions and boundaries,
   then advances positions and divides velocity by `game.drag`.
6. Once all velocity components are below 0.25, the game pauses, calls `nextMove`,
   and schedules an unpause after one second. `nextMove` calls each player's
   `setDirection` and draws the chosen vector.
7. The game-specific Player builds an observation, constructs `new this.strategy()`,
   calls `execute(observation)`, clamps power, and sets its own velocity.
8. Game-specific conditions update scores, remove eliminated players, and signal
   `CodeCollision.FinishMatch`. Soccer Chess limits moves to the current team.

Do not assume fixed delta-time integration: velocities are per tick, not per
second. Direction selection is not called every tick. Do not assume `execute`
is called once per team: it is once per player per decision, on a fresh instance.

## Extending to another game

Read its adapter before coding. Record its exact base Strategy, IDs, field
geometry, observation keys, movement conversion, win/lose conditions, and timing
in GAMES.md. Test observations and outcomes before documenting them as supported.
Use base classes rather than duplicating physics. Keep strategy code independent
of canvas, DOM, and mutable engine internals. Add the game's entry to
`js/GameInfo.js` (the launch tests require one per game), and keep that text in
step with the code whenever a rule changes.
