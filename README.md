# Prompt | Collision

<p align="center"><img width="1600" height="800" alt="image" src="https://github.com/user-attachments/assets/52af3b0a-d86a-43a5-b8a6-df82b1c2b7a0" alt="prompt | collision" /></p>

An AI-authoring variant of [Code Collision](https://github.com/alishahnovin/codecollision):
prompt a coding agent with your team's play style, then run its strategy as ordinary
JavaScript in the original game engine.

**Start with [index.html](index.html)** to pick a game, read its objective and
rules, then create a new strategy (copy a prompt for your agent) or load an
existing one and start a local match.
Agents should read [AGENTS.md](AGENTS.md) and [AI/README.md](AI/README.md).
The [AI specs](AI/README.md) cover architecture, geometry, angles, power,
per-game observations, known limitations, and validation. A tested
[three-role Soccer example](strategies/Soccer/GuardAttackExplore.js) is included.

All upstream code and Git history are retained. Runtime class names and
`codecollision.html` remain compatible; no AI SDK, packages, or build step were
added. Everything runs offline: the editor is built in and the Didact Gothic font
is included with its [license](assets/fonts/DidactGothic-OFL.txt). Preserve the
upstream [LICENSE](LICENSE).

**Contributing or competing?** Read [GUARDRAILS.md](GUARDRAILS.md): competitors
change only strategy files, and every commit must pass the tests and principle
checks (`git config core.hooksPath .githooks`, once per clone).

## Original Code Collision documentation

<p align="center"> <img src="https://www.codecollision.dev/git-head.png" alt="code / collision" /> </p>

People enter the coding world in a differently than when I was growing up. The internet increased our reach and many first-steps are in building business, productivity, & lifestyle applications.

I grew up coding games. My peer group was made up of many who built "casual games" with only a small handful building applications. Today's new class of coders has that inverted. 

Building games taught me a lot. There were the same basics you need in a business app - front end and back end, work.  But you also got to do lots of **other** stuff: *Game mechanics, game physics (movement, acceleration, friction, gravity), collision detection*

The best part was building the in-game AI. That's where magic happens - and not just magic. **So much learning.** Translating a game strategy into code ***hard***. And ultimately, it makes you a stronger coder. 

**code / collision is an attempt to expose application developers to the world of game development, while lowering the bar so you can focus on the interesting part.**

The game dynamics are handled. Object collision is handled. **You build the strategy.**

# How does it work?
code / collision is an ever-expanding library of games that work on the same set of principles:
- 2 teams
- Can be simultaneous or turn-based
- The game mechanics are handled
- You determine what your team's strategy is for the desired game
- You write the code for that strategy:
 - You are given the game-state in the parameters
 - You return 2 things: Angle you want to move, and overall Power.
- Your code is called periodically, **once per player on your team**
<p align="center"> <img src="https://www.codecollision.dev/git-codecollision.gif" alt="code / collision" /> </p>

# How do I code my strategy?
code / collision was built in vanilla JS. As long as you know some basic JavasScript, you can write a strategy:

```javascript
class mySoccerStrategy extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this); //REQUIRED; DO NOT REMOVE
	
	execute //Return Power (0-100), and Angle (0 is forward, 90 is up, -90 is down, 180 is backwards)
	({
		id, //Represents which player this strategy is for  (Values: -1, 0, 1)
		position, // { x, y }
		field, // { width, height }
		teamMates, // [ {angle, distance, x, y, ball:{angle,distance} } ]
		otherTeam, // [ {angle, distance, x, y, ball:{angle,distance} } ]
		ball, // {angle, distance, x, y}
		ownGoal, //{ topPost{angle, distance, x, y},  bottomPost{angle, distance, x, y} }
		otherGoal //{ topPost{angle, distance, x, y},  bottomPost{angle, distance, x, y} }
		ownScore, //0, 1, 2, or 3 (game over)
		otherScore //0, 1, 2, or 3 (game over)
	})
	{
		if (id==0) { //this player will always go at the ball, with a random power-level
			return { angle: ball.angle, power:Math.random()*100 };
		}

		//this player will go for the ball if the ball is infront of the player,
		//otherwise they'll move straight back
		return { angle: Math.abs(ball.angle<90)? ball.angle : 180, power:Math.random()*100 };
	};
}
```

# How do I compete?
Right now, the idea is anyone to host their own "events." That is:
1. Get a bunch of coders together,
2. Pick one of the game types,
3. Give yourselves an agreed-upon coding time: 1 hour, 1 day, 1 week.
4. Host a competition where each strategy is pitted against the other! *(code / collision will manage the round-robin and leader-board)*

# How do I get started?
1.  Grab the code / collision repo.
2. Launch codecollision.html in the top level directory.
3. Click **Next** on the welcome screen and pick a game.
4. Read its description, objective and rules, then click **Next**.
5. Hit **Create** to use the built-in editor to build your strategy.
6. You can test your strategy in real-time by hitting **Run**.
7. When you are happy with your strategy hit **Export** to save your strategy as a .JS file.
8. You can then load your strategy and others on the strategy screen by clicking **Load**.
9. Select which strategies you want to have compete and hit **Start**.

# Running the tests
Open `tests/index.html` directly in a browser. The standalone test page covers shared classes, current game types, and browser rendering without a build step, external packages, or network access.

`sh tools/check.sh` runs that page and the principle checks in a headless browser.

Laser Tag is a three-player-per-team elimination game in a randomly generated
connected maze. Return `blastLaser: true` and `blastAngle` alongside movement
to fire after everyone stops. Friendly fire counts. First to two round wins
wins the match; rounds time out after 120 seconds and tied rounds replay. See
the [game contract](AI/GAMES.md#laser-tag) for strategy observations.

Volleyball is a three-a-side game with gravity and a net. Angles are side-on:
0 toward the net, 90 straight up, 180 back. See the
[game contract](AI/GAMES.md#volleyball).

The Prompt | Collision suites also cover the example's role fidelity, mirrored
scenarios, immutable observations, valid movement outputs, the real game/strategy
registry, and asynchronous loading of an agent-generated file. The result summary
waits for file-loading tests and reports uncaught script/resource errors.
`tests/strategy-contracts.js` demonstrates checks agents can reuse for new plans.
These checks validate generated outputs in tests; the engine also replaces
non-finite strategy results with safe numbers. Passing tests does not establish a win rate.

# Check out a demo
[![code / collision demo](https://www.codecollision.dev/video.png)](https://www.youtube.com/watch?v=89jUgw39IP8)

# Release Notes
**Unreleased** - A step-by-step launch screen replaces the game drop-down, and every game now shows its description, objective and rules.

**[2021-12-19]** - After a few tournaments, I decided to add a new game: Basically 'soccer' only with different player masses. Participants can choose their team-makeup.

**[2021-11-11]** - code / collision is in pre-release. There's some definite code-cleanup that can be done, but in the interest of proving the concept, I'm making this available to a limited audience to help identify any issues, and where we can hopefully run an actual event together.
