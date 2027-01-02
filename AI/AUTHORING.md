# Turning a user's prompt into a tested strategy

The workflow below is the default, not text the user must include in a prompt.
The user may request a different testing, opponent, or launch workflow. The
non-negotiable boundaries in [AGENTS.md](../AGENTS.md) still apply; report
which validation or launch steps were changed, skipped, or unavailable.

## Before coding

1. Obtain the full repository and read the core and selected game's source and
   specifications. If the game is unspecified, stop and ask the user to choose
   Soccer, Soccer Chess, Soccer SML, Capture the Flag, Floor is Lava, Sumo, Roller Derby,
   King of the Hill, Laser Tag, Crokinole, or Volleyball.
   Confirm the requested player count is supported.
2. Translate prose into an explicit ID-to-role table, priorities, and measurable
   scenarios. Resolve phrases such as "one player" versus player ID `"1"`, "near"
   a target, or "hover" where they affect behavior. Identify targets, distances,
   tolerances, power, switching conditions, and conflict priorities as applicable.
3. Group consequential questions into one focused clarification. Ask the user
   to provide missing tactics, roles, priorities, and thresholds; do not invent
   them or substitute a stronger but different play style. Include relevant
   player IDs, movement power, tolerances, and overlapping-condition priorities.
   Do not interpret an ambiguous answer as a numerical default.
4. Explain relevant engine limits before promising behavior. Teammate commands,
   persistent instance memory, ball ownership, and opponent velocity are not
   available in the existing observation contract. Check thresholds and target
   positions against actual radii, walls, and adapter coordinates. For example,
   a standard Soccer player has radius 20 and the ball radius 10: a center
   distance below 30 requires overlap, and a center 15 units from a wall is
   inside the player's radius. Flag conflicts and ask for clarification rather
   than silently changing the requested value.
5. Before relying on geometry, inspect the selected Player adapter, boundary
   checks and movement/drag code. Trace world, canvas and strategy coordinates,
   including a known physical point in both mirrored observations. See the
   [Sumo/Lava caveat and Sumo evidence](GEOMETRY.md#board-sizes-and-caveats).
   Prefer a solution based on available observations only when those observations
   actually support it; explain unsupported guarantees instead of guessing offsets,
   reversing angles without evidence, or changing engine code.

## Packaging

Create a uniquely named full class in `strategies/<Game>/Name.js`, extending the
selected game's base Strategy:

```javascript
class MySoccerPlan extends SoccerStrategy
{
    static strategy = CodeCollision.Register(this);

    execute({ id, position, field, ball, ownGoal })
    {
        if (String(id) === "0") {
            return { angle: ball.angle, power: 100 };
        }
        return { angle: ownGoal.topPost.angle, power: 50 };
    }
}
```

This abbreviated example is not a complete three-role strategy. See
`strategies/Soccer/GuardAttackExplore.js` for the worked sample.
Do not export modules or import packages: scripts share browser globals.
Keep all observations read-only; return finite numbers in range. Helpers should
live in the class to avoid collisions with other loaded strategies.

The file loader executes the complete class. The built-in editor adds the class
declaration and registration itself, so paste only methods/class-body code there.
Both reject code that breaks the [strategy rules](../GUARDRAILS.md#strategy-rules),
for example template literals, browser access or changes to built-ins.
Select the compatible game before loading the file. Registration derives the
display label from the class name and rejects duplicate/incompatible strategies.

## Testing intent and fidelity

- Use deterministic synthetic states for each role, danger case, switching
  condition, zero-distance target, both sides and nonnumeric-string IDs.
- For every distance or tolerance threshold, specify whether equality is included
  and test just below, exactly at, and just above it. Check switch priority when
  conditions overlap, and exercise both orientations through the real adapters.
- Assert chosen target/angle/power, not only "returned an object".
- Exercise the real Player adapter to ensure observations and physical movement
  agree, including away orientation and clamping. For ball-approach behavior,
  test actual movement when the player is between the ball and the opposing
  goal; an angle toward the goal is not necessarily movement toward the ball.
- For geometry-sensitive behavior, run the first few turns from actual spawns
  through the adapter at the default browser scale for both sides. Test alternate
  scales before claiming support. If derived spawn data is reused, check the
  next decision with a fresh strategy instance and document any reliance on a
  complete opening roster or separate constructors for the two sides.
- When a requested opening move must be inward, test its physical velocity
  before collisions against the real ring center in the same coordinate space:
  with outward radial vector `r = playerPosition - physicalCenter`, assert
  `velocity.x * r.x + velocity.y * r.y < 0`. This sign check requires a
  nonzero radial vector and applies only when inward motion is requested.
  At an edge threshold, test just inside, exactly at, and just beyond it, and
  advance the chosen motion with the engine's tick/drag rules. State whether
  clearance is measured from the player center or outer edge. Test self-propelled
  crossings separately from collision-driven movement; do not promise a
  strategy can prevent the latter.
- Run `tests/index.html` in a browser; add focused cases to an appropriate suite.
  The suite uses the real game/strategy registry and FileReader-based loader.
  Test support replaces match completion/logging and suppresses game-selection UI
  during class registration, not the registry, physics, or game classes.
  `tests/prompt-strategy.js` checks intent; `tests/strategy-contracts.js` checks
  registration, adapter contracts, loading, and fresh-instance behavior.
  Use `assertStrategyResult` to reject malformed outputs in tests. This is a test
  assertion, not an engine input-validation guarantee.
- Wait for the suite to finish and inspect the actual pass/fail results, not
  merely the opened tab. Investigate failures, fix permitted strategy or test
  issues, and rerun before launching. If a failure requires prohibited engine
  changes or cannot be inspected, explain the blocker and next step rather than
  presenting the launch as validated.
- Run the full strategy against its game's random baseline using the direct-file
  runner below, for both home and away. Inspect console decisions and errors;
  fix discrepancies in the strategy or tests and rerun. Test suite passes do not
  establish competitive strength.
- Check the opening sequence, not only a successful launch. Report a few measured
  decisions and relevant positions rather than dumping the whole log. Distinguish
  approaching an opponent, aiming directly, actual contact, and elimination:
  high power alone proves none of the last three. If an unchanged rerun repeats a
  failure, say so instead of presenting it as a fix.
- Explain where each user instruction lives in the implementation, what was
  tested, and remaining limits. Distinguish behaviors observed in the match logs
  from branches checked only by tests; an unobserved branch is not a live-match
  validation. A random-opponent match is a demonstration, not evidence of
  competitive strength. Do not invent win rates or claim guaranteed wins.

For hovering or holding position, zero power stops applying a new impulse; it
does not immediately cancel existing velocity. Inertia, drag, and collisions can
carry the player outside the requested tolerance. Explain this to the user rather
than promising a fixed position, and do not invent corrective tactics. Likewise,
full power can overshoot a waypoint; collisions and unavailable velocity data
prevent guaranteeing a goal-directed ball hit.

## Scope discipline

By default, change only the requested strategy and its focused tests, including
any needed test-harness registration. Never change core libraries or core or game
engine code, even if requested, or change the runner or other strategies to
compensate for a strategy bug. If a request needs engine work, explain the
limitation and stop rather than implementing a different strategy.
Preserve upstream attribution, plain scripts, and dependency-free tests.

## Direct-file launch and console validation

After the initial strategy and **every subsequent strategy iteration**, repeat
the requested validation and match workflow without waiting for the user to ask.
After tests pass, refresh the matching runner or reopen its complete URL so the
new strategy is loaded (use the direct-file runner by default). Preserve the
intended game, strategy, side, and any user-requested opponent or launch workflow.
Verify the actual URL, a new started event and decisions from both teams, and
whether observable decisions reflect the revision; leave the validated match
open for the user. If tests fail or validation is blocked, fix what is permitted
and rerun; otherwise explain the blocker and next step rather than presenting a
stale or unvalidated match as the new iteration. Refreshing discards the prior
run's in-memory evaluation log; prepare its optional evaluation first and
preserve it only if the user chooses, as described below.

Open the repository's `agent-run.html` using an absolute `file:///` URL and append
`?game=Soccer&strategy=strategies/Soccer/GuardAttackExplore.js`. For example,
the [included Soccer example](../agent-run.html?game=Soccer&strategy=strategies/Soccer/GuardAttackExplore.js)
opens directly without navigating the game UI. Paths in the query are relative
to the repository root and use forward slashes even on Windows; URL-encode
parameter values when constructing URLs programmatically. The strategy must be a
single `.js` file directly inside `strategies/<game ID>/`, with an alphanumeric,
hyphen, or underscore filename, and must register exactly one compatible class.

Game IDs are `Soccer`, `SoccerChess`, `SoccerSML`, `CaptureTheFlag`,
`FloorIsLava`, `Sumo`, `RollerDerby`, `KingOfTheHill`, `LaserTag`, `Crokinole`, and `Volleyball`. The runner requires an explicit game and strategy; it
does not choose either. The generated team is home by default. Append
`&side=away` to test mirrored play, or `&side=home` explicitly. The opponent is
the selected game's bundled random strategy, which independently samples angle
and power without tactical logic. Soccer SML's random players use medium size.
To inspect a baseline by itself, specify its `Random<GameID>.js` file as the
strategy; it will play against itself.

Open the browser developer console before or immediately after launch. Each
`[Prompt Collision]` JSON event records `started`, a `decision` with team,
strategy, observation and result, `error` with a message/stack, or `finished`
with winner and scores. The runner stops on an invalid result or strategy/engine
error. Review decisions for prompt fidelity as well as errors; revise only the
requested strategy and its tests, then repeat. Check the logged player ID, team,
observation, and output against each role and switching condition. Capture
startup decisions as well as later ones where the browser tools permit it.
The test suite deliberately exercises failure cases that can emit console errors;
use its individual results to distinguish expected fixture errors from unexpected
runner or strategy errors. Some games have no implemented
timeout, so a match may run indefinitely; closing the page stops its timer.
By default, leave the direct-file match open for the user after validation. If the
environment cannot open local files or expose browser-console output, report that
limitation explicitly rather than claiming validation. Do not start a server
unless the user requests it.
Only run trusted JavaScript: the runner is not a security sandbox.

The browser suite tests the launcher, registration, all random baselines, both
orientations, and error handling. It cannot prove an agent actually cloned a
repository, understood a prompt, or complied with these instructions; those
require inspecting the agent's actions and the resulting strategy.

After opening any match, inspect the browser's actual address and visible status:
some launch methods drop the query string even if it was supplied. Confirm
`game` and `strategy`, and the intended `side` (home is the default); wait for a started match and decisions on
both teams. If the parameters were lost, reopen the complete URL or use the
runner's recovery form; do not leave the user with an error page. If the runner
reports a missing file or strategy error, follow its recovery guidance and rerun
the tests before trying again. Report limitations if browser access is unavailable.

## Optional project evaluation

For every run, including failures, prepare an evaluation the user may choose to
give a Prompt | Collision coding agent. The direct-file runner's **help improve
Prompt | Collision** panel prepares a local prompt from its event log; refresh it
for a current snapshot. It retains the latest 500 events and marks omissions;
startup, error, and finish details are also summarized. It does not collect
general browser-console messages, test results, or the agent's own observations.
The in-memory log is lost when the page is reloaded or closed; copy the report
first if the user wants to keep it.

Supplement the handoff with relevant test failures, commands, actual launch
behavior, console excerpts, reproduction steps, and validation status when
available. Distinguish observed failures from hypotheses and note unavailable
evidence. Review and remove sensitive information before copying or sharing:
strategy observations and stack traces can reveal data or local paths. Nothing
is sent automatically, and the user decides whether to share or save the report.
The prompt is editable for redaction and additional evidence; refreshing or
reopening the panel replaces edits with a new snapshot.

Organize recommendations under core engine bug fixes, game engine bug fixes,
and future agent-instruction improvements. Only suggest fixes supported by
evidence and intended to preserve existing functionality; state "no supported
recommendation" for a category without evidence. Guidance improvements must not
prescribe in-game strategies. An evaluation is not permission to change core
libraries, engines, other strategies, or the runner while authoring a strategy.
Do not create a repository report file unless the user asks for one.
