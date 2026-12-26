(function() {
	"use strict";

	var status = document.getElementById("status");
	var gameContainer = document.getElementById("game");
	var games = {
		Soccer: { label: "Soccer", random: "strategies/Soccer/RandomSoccer.js" },
		SoccerChess: { label: "Soccer Chess", random: "strategies/SoccerChess/RandomSoccerChess.js" },
		SoccerSML: { label: "Soccer SML", random: "strategies/SoccerSML/RandomSoccerSML.js" },
		CaptureTheFlag: { label: "Capture the Flag", random: "strategies/CaptureTheFlag/RandomCaptureTheFlag.js" },
		FloorIsLava: { label: "Floor is Lava", random: "strategies/FloorIsLava/RandomFloorIsLava.js" },
		Sumo: { label: "Sumo", random: "strategies/Sumo/RandomSumo.js" }
	};
	var activeGame = null;
	var failed = false;
	var finished = false;

	function emit(type, data)
	{
		var event = Object.assign({ type: type }, data || {});
		console[type === "error" ? "error" : "log"]("[Prompt Collision] " + JSON.stringify(event));
		if (window.parent !== window)
		{
			window.parent.postMessage({
				source: "prompt-collision-agent-run", type: type,
				team: event.team, strategy: event.strategy, message: event.message, result: event.result,
				winner: event.winner, homeScore: event.homeScore, awayScore: event.awayScore
			}, "*");
		}
	}

	function stop()
	{
		if (activeGame && activeGame.timer && activeGame.timer.interval)
		{
			activeGame.stop();
		}
		else if (activeGame) { activeGame.paused = true; }
	}

	function fail(error)
	{
		if (failed || finished) { return; }
		failed = true;
		stop();
		var message = error && error.message ? error.message : String(error);
		status.className = "error";
		status.textContent = "Run failed: " + message;
		emit("error", { message: message, stack: error && error.stack ? error.stack : null });
	}

	function loadStrategy(path)
	{
		return new Promise(function(resolve, reject) {
			var before = CodeCollision.Strategies.length;
			var errorsBefore = agentStartupErrors.length;
			var script = document.createElement("script");
			script.onload = function() {
				if (agentStartupErrors.length > errorsBefore)
				{
					reject(agentStartupErrors[errorsBefore]);
				}
				else if (CodeCollision.Strategies.length !== before + 1)
				{
					reject(new Error("Strategy must register exactly one new compatible class: " + path));
				}
				else { resolve(CodeCollision.Strategies[before]); }
			};
			script.onerror = function() { reject(new Error("Could not load strategy: " + path)); };
			script.src = path;
			document.head.appendChild(script);
		});
	}

	function instrument(Type, team)
	{
		class ObservedStrategy extends Type
		{
			constructor(...args)
			{
				super(...args);
				var execute = this.execute;
				this.execute = function(state) {
					if (failed || finished) { throw new Error("Match is no longer running"); }
					var result = execute.call(this, state);
					if (!result || !Number.isFinite(result.angle) || !Number.isFinite(result.power) ||
						result.power < 0 || result.power > 100)
					{
						throw new Error(Type.name + " returned invalid angle or power for player " + state.id);
					}
					emit("decision", {
						team: team, strategy: Type.name, state: state,
						result: { angle: result.angle, power: result.power }
					});
					return result;
				};
			}
		}
		ObservedStrategy.label = Type.label;
		return ObservedStrategy;
	}

	async function start()
	{
		if (agentStartupErrors.length) { throw agentStartupErrors[0]; }
		var params = new URLSearchParams(location.search);
		var gameKey = params.get("game");
		var choice = Object.prototype.hasOwnProperty.call(games, gameKey) ? games[gameKey] : null;
		if (!choice)
		{
			throw new Error("Choose a game using ?game=. Options: " + Object.keys(games).join(", "));
		}
		var path = params.get("strategy");
		if (!path)
		{
			throw new Error("Provide a repository-relative strategy path using &strategy=strategies/" + gameKey + "/YourStrategy.js");
		}
		var pathMatch = /^(?:strategies|tests\/fixtures)\/([A-Za-z0-9_-]+)\/[A-Za-z0-9_-]+\.js$/.exec(path);
		if (!pathMatch || pathMatch[1] !== gameKey)
		{
			throw new Error("Strategy path must be a .js file directly inside strategies/" + gameKey + "/");
		}
		var side = params.has("side") ? params.get("side") : "home";
		if (side !== "home" && side !== "away") { throw new Error("side must be home or away"); }

		CodeCollision.GameType = CodeCollision.GameTypes[choice.label];
		if (!CodeCollision.GameType || !CodeCollision.GameType.hasLaunched)
		{
			throw new Error("Game registration failed: " + choice.label);
		}
		CodeCollision.Strategies = [];
		var candidate = await loadStrategy(path);
		var random = path === choice.random ? candidate : await loadStrategy(choice.random);
		var home = instrument(side === "home" ? candidate : random, "home");
		var away = instrument(side === "away" ? candidate : random, "away");

		CodeCollision.Log = fail;
		CodeCollision.FinishMatch = function() {
			if (failed || finished) { return; }
			finished = true;
			stop();
			var winner = activeGame.winner;
			var winnerSide = winner === home ? "home" : winner === away ? "away" : null;
			status.textContent = "Finished: " + (winnerSide || "draw") + ". See console for details.";
			emit("finished", {
				winner: winnerSide,
				homeScore: activeGame.homeTeam.score,
				awayScore: activeGame.awayTeam.score
			});
		};

		var info = CodeCollision.GameType;
		activeGame = new info.gameType({
			homeStrategy: home, awayStrategy: away, playerType: info.playerType,
			teamType: info.teamType, isEditMode: false
		});
		if (failed) { stop(); return; }
		CodeCollision.Game = activeGame;
		gameContainer.appendChild(activeGame.canvas);
		activeGame.start();
		if (failed) { stop(); return; }
		status.textContent = choice.label + ": " + candidate.label + " (" + side + ") vs. " + random.label + ".";
		emit("started", { game: gameKey, strategy: candidate.label, side: side, opponent: random.label });
	}

	window.addEventListener("error", function(event) {
		if (!failed && !finished) { fail(event.error || new Error(event.message || "Script error")); }
	});
	window.addEventListener("unhandledrejection", function(event) { fail(event.reason); });
	window.addEventListener("beforeunload", stop);
	start().catch(fail);
})();
