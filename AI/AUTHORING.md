# Turning a user's prompt into a tested strategy

## Before coding

1. Confirm the game and the requested player count is supported.
2. Translate prose into an explicit ID-to-role table, priorities, and measurable
   scenarios. "Guard" should name a region and interception rule; "attack" should
   name a target; "explore" should define its switching conditions.
3. Resolve conflicts (always attack vs retreat on danger) and clarify consequential
   ambiguities. Do not silently substitute a stronger but different play style.
4. State assumptions about coordination, randomness and persistence. No teammate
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
- Load the full strategy in the real game and compare against at least one
  baseline. Test suite passes do not establish competitive strength.
- Explain where each user instruction lives in the implementation, what was
  tested, and remaining limits. Do not invent win rates or claim guaranteed wins.

## Scope discipline

Do not change the engine to compensate for a strategy bug. If a requested feature
needs engine work, describe it separately and ask for approval. Preserve upstream
game classes, source/license attribution, plain scripts, and dependency-free tests.
Update these specs when intentionally changing a contract or adding a game.
