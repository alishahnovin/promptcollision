# Start here: prompt a strategy

Prompt | Collision keeps Code Collision's game engine and lets you describe a
team's behavior to a coding agent. The agent writes a local strategy file; no AI
service is called by the game. Open [the user entry point](../index.html).
Choose a game, read its objective and rules, then open **Create a new strategy**
to describe your plan and copy the prepared prompt into your coding agent. To try
a bundled or previously authored strategy instead, open **Load an existing
strategy**. A custom file must be saved directly in
`strategies/<game ID>/` with the filename shown on the page.

If you do not already have the complete repository locally, clone it with
`git clone https://github.com/alishahnovin/promptcollision.git` and work in the
new checkout. Do not overwrite an existing directory.

## A prompt you can copy

> Read AGENTS.md and AI/README.md, then the engine and game specifications linked
> there. Build a Soccer strategy named GuardAttackExplore. Assign player "-1" to
> guard our goal, player "0" to always attack the ball, and player "1" to alternate
> between supporting the attacker and covering midfield based on the ball's
> position. Preserve those roles when our team is mirrored.

The agent instructions already include the default testing and launch workflow;
after every strategy revision, the agent should validate it and refresh or reopen
the match without another prompt. You can discuss changes to this workflow with
your agent. Agents must not change core libraries or invent tactics you have not
provided.

Specify the game, role per player, priorities, risk tolerance, and what
"explore" or "try different strategies" means. Exploration can mean deterministic
state-based switching, reproducible randomness, or persistent learning; these
are different requirements. The current engine recreates strategy instances
on every call, so instance fields do not retain learning across moves.

## Required reading order for agents

1. [ENGINE.md](ENGINE.md): source map and execution lifecycle.
2. [GEOMETRY.md](GEOMETRY.md): board coordinates, mirrored angles, power,
   physics, and the [Sumo/Lava caveat and Sumo case](GEOMETRY.md#board-sizes-and-caveats).
3. [GAMES.md](GAMES.md): the selected game's state contract and limitations.
4. [AUTHORING.md](AUTHORING.md): translating intent, packaging, and
   [physical and live validation](AUTHORING.md#testing-intent-and-fidelity).
   [js/GameInfo.js](../js/GameInfo.js) holds the short description, objective and
   rules players see at launch; GAMES.md has the exact state contract.
5. Inspect the selected game's `init.js`, Game, Player, and Strategy sources.
   Source is authoritative when adding new games or investigating discrepancies.

## Try the included example

[GuardAttackExplore.js](../strategies/Soccer/GuardAttackExplore.js) implements the
sample prompt using three fixed roles and state-based switching. Open the
[direct-file example](../agent-run.html?game=Soccer&strategy=strategies/Soccer/GuardAttackExplore.js)
in a browser. It immediately plays against the Soccer random baseline without
the game-selection UI or a server. Open the browser console to inspect decisions.
See [AUTHORING.md](AUTHORING.md#direct-file-launch-and-console-validation)
for all game IDs, URL parameters, and the default validation process.

Run [tests/index.html](../tests/index.html) directly from a local file to check
the engine, random baselines, direct runner and example. Both the runner and
the tests are offline and dependency-free. Wait for the test results; if any
fail, share the listed details with your agent and rerun after fixing them. If
the match opens without its parameters or a strategy cannot load, use the
runner's recovery form and follow its next steps. A completed match shows its
result and a factual review prompt; it does not automatically evaluate tactics.
Each run also collects a bounded local runner log for an optional project
evaluation prompt. Open **help improve Prompt | Collision** to review and copy it;
it asks an agent about evidence-backed engine bugs and future guidance, not
in-game tactics. No data is sent automatically. Review the log for sensitive
details and add relevant test or agent observations yourself before sharing.
The original
[interactive launcher](../codecollision.html) also runs offline; its editor
expects a class body, not the complete `.js` class. Run `sh tools/check.sh` for
the full suite plus the [project principle checks](../GUARDRAILS.md).

## Boundaries

The current games have three players per team (five in Crokinole). A prompt requesting a different
count requires a separately agreed engine/game change, not merely a strategy.
Strategies return movement, not teleportation, possession, kicks, or commands to
other players. All loaded JavaScript executes with the page's privileges: only
load code you trust.
