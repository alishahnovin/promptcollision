(function() {
	"use strict";

	var status = document.getElementById("status");
	if (typeof PromptCollisionEvaluation === "undefined")
	{
		var missingEvaluation = "Could not load the evaluation component. Restore the complete repository and reload this page.";
		status.className = "error";
		status.textContent = "Run failed: " + missingEvaluation;
		console.error("[Prompt Collision] " + missingEvaluation);
		if (window.parent !== window)
		{
			window.parent.postMessage({ source: "prompt-collision-agent-run", type: "error", message: missingEvaluation }, "*");
		}
		return;
	}
	var gameContainer = document.getElementById("game");
	var recovery = document.getElementById("recovery");
	var recoveryGame = document.getElementById("recovery-game");
	var recoveryStrategy = document.getElementById("recovery-strategy");
	var recoverySide = document.getElementById("recovery-side");
	var recoveryFile = document.getElementById("recovery-file");
	var recoveryFileContainer = document.getElementById("recovery-file-container");
	var games = {
		Soccer: { label: "Soccer", random: "strategies/Soccer/RandomSoccer.js" },
		SoccerChess: { label: "Soccer Chess", random: "strategies/SoccerChess/RandomSoccerChess.js" },
		SoccerSML: { label: "Soccer SML", random: "strategies/SoccerSML/RandomSoccerSML.js" },
		CaptureTheFlag: { label: "Capture the Flag", random: "strategies/CaptureTheFlag/RandomCaptureTheFlag.js" },
		FloorIsLava: { label: "Floor is Lava", random: "strategies/FloorIsLava/RandomFloorIsLava.js" },
		Sumo: { label: "Sumo", random: "strategies/Sumo/RandomSumo.js" },
		RollerDerby: { label: "Roller Derby", random: "strategies/RollerDerby/RandomRollerDerby.js" },
		KingOfTheHill: { label: "King of the Hill", random: "strategies/KingOfTheHill/RandomKingOfTheHill.js" },
		LaserTag: { label: "Laser Tag", random: "strategies/LaserTag/RandomLaserTag.js" },
		Crokinole: { label: "Crokinole", random: "strategies/Crokinole/RandomCrokinole.js" },
		Volleyball: { label: "Volleyball", random: "strategies/Volleyball/RandomVolleyball.js" }
	};
	var activeGame = null;
	var failed = false;
	var finished = false;
	var decisions = { home: 0, away: 0 };
	var lastDecisions = {};
	var initialParams = new URLSearchParams(location.search);
	var evaluation = PromptCollisionEvaluation.create({
		game: initialParams.get("game"),
		strategy: initialParams.get("strategy"),
		side: initialParams.has("side") ? initialParams.get("side") : "home"
	});
	var evaluationPanel = document.getElementById("evaluation");
	var evaluationPrompt = document.getElementById("evaluation-prompt");
	var evaluationCopyStatus = document.getElementById("evaluation-copy-status");

	function refreshEvaluation()
	{
		evaluationPrompt.value = evaluation.render(status.textContent);
		evaluationCopyStatus.textContent = "";
	}

	evaluationPanel.addEventListener("toggle", function() {
		if (evaluationPanel.open) { refreshEvaluation(); }
	});
	document.getElementById("evaluation-refresh").addEventListener("click", refreshEvaluation);
	document.getElementById("evaluation-copy").addEventListener("click", async function() {
		var text = evaluationPrompt.value;
		try
		{
			if (!navigator.clipboard || !navigator.clipboard.writeText) { throw new Error("Clipboard access is unavailable"); }
			await navigator.clipboard.writeText(text);
			evaluationCopyStatus.textContent = "Copied. Review the prompt before sharing it with an agent.";
		}
		catch (error)
		{
			evaluationPrompt.focus();
			evaluationPrompt.select();
			evaluationCopyStatus.textContent = "Could not copy: " + (error && error.message ? error.message : String(error)) +
				". The prompt is selected; copy it manually.";
		}
	});

	function addOption(select, value, label)
	{
		var option = document.createElement("option");
		option.value = value;
		option.textContent = label;
		select.appendChild(option);
	}

	function updateRecoveryStrategies()
	{
		recoveryStrategy.replaceChildren();
		addOption(recoveryStrategy, "", "Select a strategy");
		if (games[recoveryGame.value])
		{
			addOption(recoveryStrategy, "random", "Random baseline");
			if (recoveryGame.value === "Soccer") { addOption(recoveryStrategy, "example", "Guard / attack / explore example"); }
			addOption(recoveryStrategy, "custom", "My strategy file");
		}
		recoveryStrategy.disabled = !recoveryGame.value;
		updateRecoveryFile();
	}

	function updateRecoveryFile()
	{
		var custom = recoveryStrategy.value === "custom";
		recoveryFileContainer.hidden = !custom;
		recoveryFile.required = custom;
		document.getElementById("recovery-file-hint").textContent =
			"Save the file directly in strategies/" + recoveryGame.value + "/, then enter its filename here.";
	}

	addOption(recoveryGame, "", "Select a game");
	Object.keys(games).forEach(function(key) { addOption(recoveryGame, key, games[key].label); });
	recoveryGame.addEventListener("change", updateRecoveryStrategies);
	recoveryStrategy.addEventListener("change", updateRecoveryFile);
	document.getElementById("recovery-form").addEventListener("submit", function(event) {
		event.preventDefault();
		var game = recoveryGame.value;
		var choice = recoveryStrategy.value;
		var filename = choice === "random" ? "Random" + game + ".js" :
			choice === "example" ? "GuardAttackExplore.js" : recoveryFile.value.trim();
		if (!Object.prototype.hasOwnProperty.call(games, game) || !choice ||
			!/^[A-Za-z0-9_-]+\.js$/.test(filename)) { return; }
		var params = new URLSearchParams({ game: game, strategy: "strategies/" + game + "/" + filename, side: recoverySide.value });
		location.href = "agent-run.html?" + params.toString();
	});
	document.getElementById("replay").addEventListener("click", function() { location.reload(); });

	function showRecovery(message)
	{
		var params = new URLSearchParams(location.search);
		var game = params.get("game");
		recoveryGame.value = Object.prototype.hasOwnProperty.call(games, game) ? game : "";
		updateRecoveryStrategies();
		var path = params.get("strategy") || "";
		if (recoveryGame.value && path === games[game].random) { recoveryStrategy.value = "random"; }
		else if (game === "Soccer" && path === "strategies/Soccer/GuardAttackExplore.js") { recoveryStrategy.value = "example"; }
		else if (recoveryGame.value && path.indexOf("strategies/" + game + "/") === 0)
		{
			recoveryStrategy.value = "custom";
			recoveryFile.value = path.slice(("strategies/" + game + "/").length);
		}
		updateRecoveryFile();
		recoverySide.value = params.get("side") === "away" ? "away" : "home";
		var help = !location.search ? "Select a game and strategy below to start, or use getting started to create a strategy with your agent." :
			"Select the game and strategy below, or ask your agent to verify the complete match URL and fix the reported error.";
		if (message.indexOf("Could not load strategy") !== -1)
		{
			help = "Check that the strategy file exists in the selected game's strategies folder and that its filename matches exactly, then try again.";
		}
		else if (message.indexOf("register exactly one") !== -1 || message.indexOf("invalid angle or power") !== -1)
		{
			help = "Ask your agent to fix the strategy, run the focused tests, and try the match again. Keep the error above for the agent.";
		}
		document.getElementById("recovery-help").textContent = help;
		recovery.hidden = false;
	}

	function emit(type, data)
	{
		var event = Object.assign({ type: type }, data || {});
		evaluation.record(event);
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
		var needsSetup = !location.search && message.indexOf("Choose a game") === 0;
		status.className = needsSetup ? "" : "error";
		status.textContent = needsSetup ? "Choose a game and strategy to start your match." : "Run failed: " + message;
		showRecovery(message);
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
					if (typeof LaserTagGame !== "undefined" && activeGame instanceof LaserTagGame &&
						((result.blastLaser !== undefined && typeof result.blastLaser !== "boolean") ||
						(result.blastLaser === true && !Number.isFinite(result.blastAngle))))
					{
						throw new Error(Type.name + " returned an invalid laser command for player " + state.id);
					}
					var decision = { angle: result.angle, power: result.power };
					if (result.blastLaser !== undefined) { decision.blastLaser = result.blastLaser; }
					if (result.blastAngle !== undefined) { decision.blastAngle = result.blastAngle; }
					// Volleyball asks a waiting player every tick, so log only changes.
					if (typeof VolleyballGame !== "undefined" && activeGame instanceof VolleyballGame)
					{
						var player = team + " " + state.id;
						var choiceKey = result.angle + " " + result.power;
						if (lastDecisions[player] === choiceKey) { return result; }
						lastDecisions[player] = choiceKey;
					}
					emit("decision", {
						team: team, strategy: Type.name, state: state,
						result: decision
					});
					decisions[team]++;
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
			var scored = gameKey === "Soccer" || gameKey === "SoccerChess" || gameKey === "SoccerSML" || gameKey === "CaptureTheFlag" || gameKey === "LaserTag" || gameKey === "Volleyball";
			var homeValue = scored ? "score " + activeGame.homeTeam.score : activeGame.homeTeam.players.length + " players remaining";
			var awayValue = scored ? "score " + activeGame.awayTeam.score : activeGame.awayTeam.players.length + " players remaining";
			var result = winnerSide ? (winnerSide === side ? "Your strategy won." : "The random opponent won.") : "The match ended in a draw.";
			if (activeGame.timer && activeGame.timer.hasTimedOut) { result += " Time expired."; }
			else if (scored && (activeGame.homeTeam.score >= activeGame.maxScore || activeGame.awayTeam.score >= activeGame.maxScore))
			{
				result += " The score limit was reached.";
			}
			else if (!scored && (activeGame.homeTeam.players.length === 0 || activeGame.awayTeam.players.length === 0))
			{
				result += " A team was eliminated.";
			}
			var ownTeam = side === "home" ? activeGame.homeTeam : activeGame.awayTeam;
			var otherTeam = side === "home" ? activeGame.awayTeam : activeGame.homeTeam;
			var review = "Compare its logged decisions with your intended roles and priorities; ask your agent to investigate any differences.";
			if (scored && ownTeam.score === 0) { review = "No points were scored by your team; review its attacking decisions and opportunities with your agent."; }
			else if (scored && otherTeam.score > 0) { review = "Your team conceded " + otherTeam.score + "; review the decisions around those scores with your agent."; }
			else if (!scored && ownTeam.players.length < 3) { review = "Your team lost players; review their decisions and positions with your agent."; }
			if (gameKey === "RollerDerby")
			{
				var bestLap = function(team) {
					var best = Math.max.apply(null, team.players.map(function(player) { return player.progress; }));
					return "best lap " + Math.max(0, Math.min(100, Math.floor(best * 100))) + "%";
				};
				homeValue = bestLap(activeGame.homeTeam);
				awayValue = bestLap(activeGame.awayTeam);
				if (winnerSide) { result += " A player completed the lap."; }
				review = "Review your players' angles and contact with other players with your agent.";
			}
			if (gameKey === "Crokinole")
			{
				var pieces = function(team) { return "sunk " + team.score + ", " + team.players.length + " left on the board"; };
				homeValue = pieces(activeGame.homeTeam);
				awayValue = pieces(activeGame.awayTeam);
				review = "Review your shots that missed the hole or lost pieces to the gutter with your agent.";
			}
			if (gameKey === "KingOfTheHill")
			{
				homeValue = "crown time " + activeGame.formatTime(activeGame.homeTeam.score);
				awayValue = "crown time " + activeGame.formatTime(activeGame.awayTeam.score);
				review = "Review how your players reached and kept the crown with your agent.";
			}
			status.textContent = choice.label + " match finished.";
			document.getElementById("summary-result").textContent = result;
			document.getElementById("summary-home").textContent = "Home: " + home.label + " - " + homeValue;
			document.getElementById("summary-away").textContent = "Away: " + away.label + " - " + awayValue;
			document.getElementById("summary-assessment").textContent = "Your strategy (" + side + ") made " + decisions[side] +
				" decisions. " + review;
			gameContainer.hidden = true;
			document.getElementById("summary").hidden = false;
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
