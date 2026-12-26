# Turning a user's prompt into a tested strategy

## Before coding

1. Obtain the full repository and read the core and selected game's source and
   specifications. If the game is unspecified, stop and ask the user to choose
   Soccer, Soccer Chess, Soccer SML, Capture the Flag, Floor is Lava, or Sumo.
   Confirm the requested player count is supported.
2. Translate prose into an explicit ID-to-role table, priorities, and measurable
   scenarios. "Guard" should name a region and interception rule; "attack" should
   name a target; "explore" should define its switching conditions.
3. Resolve conflicts (always attack vs retreat on danger) and clarify consequential
   ambiguities. Do not silently substitute a stronger but different play style.
4. Ask the user to resolve consequential ambiguities; never invent a strategy,
   tactics, roles, or priorities. No teammate
   commands, persistent instance memory, ball ownership or opponent velocity is
   available in the existing observation contract.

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
Select the compatible game before loading the file. Registration derives the
display label from the class name and rejects duplicate/incompatible strategies.

## Testing intent and fidelity

- Use deterministic synthetic states for each role, danger case, switching
  condition, zero-distance target, both sides and nonnumeric-string IDs.
- Assert chosen target/angle/power, not only "returned an object".
- Exercise the real Player adapter to ensure observations and physical movement
  agree, including away orientation and clamping.
- Run `tests/index.html` in a browser; add focused cases to an appropriate suite.
  The suite uses the real game/strategy registry and FileReader-based loader.
  Test support replaces match completion/logging and suppresses game-selection UI
  during class registration, not the registry, physics, or game classes.
  `tests/prompt-strategy.js` checks intent; `tests/strategy-contracts.js` checks
  registration, adapter contracts, loading, and fresh-instance behavior.
  Use `assertStrategyResult` to reject malformed outputs in tests. This is a test
  assertion, not an engine input-validation guarantee.
- Run the full strategy against its game's random baseline using the direct-file
  runner below, for both home and away. Inspect console decisions and errors;
  fix discrepancies in the strategy or tests and rerun. Test suite passes do not
  establish competitive strength.
- Explain where each user instruction lives in the implementation, what was
  tested, and remaining limits. Do not invent win rates or claim guaranteed wins.

## Scope discipline

Change only the requested strategy and its focused tests, including any needed
test-harness registration. Never change core or game engine code, the runner, or
other strategies to compensate for a strategy bug. If a request needs engine work,
explain the limitation and stop rather than implementing a different strategy.
Preserve upstream attribution, plain scripts, and dependency-free tests.

## Direct-file launch and console validation

Open the repository's `agent-run.html` using an absolute `file:///` URL and append
`?game=Soccer&strategy=strategies/Soccer/GuardAttackExplore.js`. For example,
the [included Soccer example](../agent-run.html?game=Soccer&strategy=strategies/Soccer/GuardAttackExplore.js)
opens directly without navigating the game UI. Paths in the query are relative
to the repository root and use forward slashes even on Windows; URL-encode
parameter values when constructing URLs programmatically. The strategy must be a
single `.js` file directly inside `strategies/<game ID>/`, with an alphanumeric,
hyphen, or underscore filename, and must register exactly one compatible class.

Game IDs are `Soccer`, `SoccerChess`, `SoccerSML`, `CaptureTheFlag`,
`FloorIsLava`, and `Sumo`. The runner requires an explicit game and strategy; it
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
requested strategy and its tests, then repeat. Some games have no implemented
timeout, so a match may run indefinitely; closing the page stops its timer.
On successful validation, leave the direct-file match open for the user. If the
environment cannot open local files or expose browser-console output, report that
limitation explicitly instead of substituting a server or claiming validation.
Only run trusted JavaScript: the runner is not a security sandbox.

The browser suite tests the launcher, registration, all random baselines, both
orientations, and error handling. It cannot prove an agent actually cloned a
repository, understood a prompt, or complied with these instructions; those
require inspecting the agent's actions and the resulting strategy.
