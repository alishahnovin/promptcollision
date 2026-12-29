function withRegistry(label, run)
{
	var previousType = CodeCollision.GameType;
	var previousStrategies = CodeCollision.Strategies;
	CodeCollision.GameType = label ? CodeCollision.GameTypes[label] : false;
	CodeCollision.Strategies = [];
	try { run(); }
	finally
	{
		CodeCollision.GameType = previousType;
		CodeCollision.Strategies = previousStrategies;
	}
}

test("Numeric assertions reject non-finite values rather than reporting a false pass", function() {
	[NaN, Infinity, undefined].forEach(function(value) {
		assertThrows(function() { assertClose(value, 0, 1e-10); });
	});
	assertThrows(function() { assertEqual({ angle: undefined }, { angle: null }); });
	assertThrows(function() { assertEqual({ angle: undefined }, {}); });
});

test("Strategy result checks reject missing, non-finite, and out-of-range outputs", function() {
	[
		undefined, {}, { angle: NaN, power: 10 }, { angle: Infinity, power: 10 },
		{ angle: 0, power: undefined }, { angle: 0, power: NaN },
		{ angle: 0, power: -1 }, { angle: 0, power: 101 }, { angle: "90", power: 10 }
	].forEach(function(result) {
		assertThrows(function() { assertStrategyResult(result); });
	});
});

test("Real registry accepts the example and derives its display label", function() {
	withRegistry("Soccer", function() {
		CodeCollision.Register(GuardAttackExplore);
		assert(CodeCollision.Strategies[0] === GuardAttackExplore);
		assertEqual(GuardAttackExplore.label, "GuardAttackExplore");
	});
});

test("Real registry prevents repeated registration and case-insensitive name collisions", function() {
	withRegistry("Soccer", function() {
		class RegisteredPlan extends SoccerStrategy {}
		var duplicate = class registeredplan extends SoccerStrategy {};
		CodeCollision.Register(RegisteredPlan);
		CodeCollision.Register(RegisteredPlan);
		CodeCollision.Register(duplicate);
		assertEqual(CodeCollision.Strategies.length, 1);
		assert(CodeCollision.Strategies[0] === RegisteredPlan);
	});
});

test("Real registry ignores strategies before a game is selected", function() {
	withRegistry(false, function() {
		CodeCollision.Register(GuardAttackExplore);
		assertEqual(CodeCollision.Strategies.length, 0);
	});
});

test("Real registry rejects a strategy for an incompatible game", function() {
	withRegistry("Sumo", function() {
		CodeCollision.Register(GuardAttackExplore);
		assertEqual(CodeCollision.Strategies.length, 0);
	});
});

test("Real registry unregisters only the specified strategy", function() {
	withRegistry("Soccer", function() {
		class OtherPlan extends SoccerStrategy {}
		CodeCollision.Register(GuardAttackExplore);
		CodeCollision.Register(OtherPlan);
		CodeCollision.Unregister(GuardAttackExplore);
		CodeCollision.Unregister(GuardAttackExplore);
		assertEqual(CodeCollision.Strategies.length, 1);
		assert(CodeCollision.Strategies[0] === OtherPlan);
	});
});

test("Round robin schedules every pair of generated strategies exactly once", function() {
	var plans = [GuardAttackExplore, class SecondPlan extends SoccerStrategy {}, class ThirdPlan extends SoccerStrategy {}];
	var rounds = CodeCollision.RoundRobin(plans);
	assertEqual(rounds.length, 3);
	var pairs = rounds.map(function(round) {
		assert(round.a !== round.b);
		return [plans.indexOf(round.a), plans.indexOf(round.b)].sort().join(":");
	}).sort();
	assertEqual(pairs, ["0:1", "0:2", "1:2"]);
});

test("Round robin handles no strategies and a single self-play strategy", function() {
	assertEqual(CodeCollision.RoundRobin([]), []);
	var rounds = CodeCollision.RoundRobin([GuardAttackExplore]);
	assertEqual(rounds.length, 1);
	assert(rounds[0].a === GuardAttackExplore && rounds[0].b === GuardAttackExplore);
});

[
	"Soccer", "Soccer Chess", "Soccer SML", "Capture the Flag", "Floor is Lava", "Sumo"
].forEach(function(label) {
	test(label + " generated strategies honor angle and power through both player adapters", function() {
		var metadata = CodeCollision.GameTypes[label];
		[-10, 0, 50, 100, 1000].forEach(function(requestedPower) {
			var observed = [];
			var Plan = class extends metadata.baseStrategy
			{
				execute(state)
				{
					observed.push(state);
					return { angle: 90, power: requestedPower };
				}
			};
			Plan.label = "Adapter contract";
			var game = createGame(metadata.gameType, Plan);
			if (label === "Soccer Chess") { game.currentTeamTurn = game.homeTeam; }
			observed.length = 0;
			var home = game.homeTeam.players[0];
			var away = game.awayTeam.players[0];
			var homeVector = home.setDirection();
			if (label === "Soccer Chess") { game.currentTeamTurn = game.awayTeam; }
			var awayVector = away.setDirection();
			var speed = Math.max(0, Math.min(10, requestedPower / 10));
			assertClose(homeVector.vx, 0, 1e-10);
			assertClose(awayVector.vx, 0, 1e-10);
			assertClose(homeVector.vy, -speed, 1e-10);
			assertClose(awayVector.vy, -speed, 1e-10);
			assertEqual(observed.length, 2);
			observed.forEach(function(state) {
				assert(Number.isFinite(state.position.x) && Number.isFinite(state.position.y));
				assertEqual([state.teamMates.length, state.otherTeam.length], [2, 3]);
				assert(typeof state.id === "string");
				assert(state.field.width > 0 || state.field.radius > 0);
			});
		});
	});
});

test("Roller Derby strategies clamp requested power to the shared range", function() {
	[[-10, 0], [50, 5], [1000, 10]].forEach(function(pair) {
		var game = createGame(RollerDerbyGame, createStrategy(0, pair[0]));
		var vector = game.homeTeam.players[0].setDirection();
		assertClose(Math.hypot(vector.vx, vector.vy), pair[1], 1e-10);
	});
});

test("Player adapters construct a fresh strategy instance for every decision", function() {
	var Plan = class extends SoccerStrategy
	{
		calls = 0;
		execute()
		{
			this.calls++;
			return { angle: 0, power: this.calls * 10 };
		}
	};
	Plan.label = "Instance lifetime";
	var game = createGame(SoccerGame, Plan);
	var player = game.homeTeam.players[0];
	var first = player.setDirection();
	var implementation = player.strategyImplementation;
	var second = player.setDirection();
	assertEqual([first.vx, second.vx], [1, 1]);
	assert(player.strategyImplementation !== implementation);
});

test("A failing generated strategy is logged without preventing other players from choosing moves", function() {
	var game = makeGame();
	var failure = new Error("Generated strategy failed");
	var logged = [];
	var drawn = [];
	var previousLog = CodeCollision.Log;
	CodeCollision.Log = function(error) { logged.push(error); };
	game.players = [
		{ setDirection: function() { throw failure; } },
		{ radius: 20, color: "blue", setDirection: function() { return { x: 10, y: 20, vx: 1, vy: 0 }; } }
	];
	game.drawVector = function(vector) { drawn.push(vector); };
	try
	{
		game.nextMove();
		assertEqual(logged.length, 1);
		assert(logged[0] === failure);
		assertEqual(drawn.length, 1);
		assertEqual(drawn[0].vx, 1);
	}
	finally { CodeCollision.Log = previousLog; }
});

test("Real file loader registers a complete agent-generated class and runs its roles", async function() {
	var previousType = CodeCollision.GameType;
	var previousStrategies = CodeCollision.Strategies;
	var previousEditor = CodeCollision.Editor;
	var previousPresent = CodeCollision.PresentGameOptions;
	var previousGame = CodeCollision.Game;
	var previousContainer = CodeCollision.Container;
	var previousLeaderBoard = CodeCollision.LeaderBoard;
	var previousOptions = CodeCollision.InGameOptions;
	var existingScripts = new Set(document.querySelectorAll("script"));
	var intervals = [];
	var timeouts = [];
	var originalSetInterval = window.setInterval;
	var originalSetTimeout = window.setTimeout;
	var completionTimer;
	CodeCollision.GameType = CodeCollision.GameTypes["Soccer"];
	// A file may extend a strategy only after that strategy has been loaded.
	CodeCollision.Strategies = [GuardAttackExplore];
	CodeCollision.Editor = { enabled: false };
	window.setInterval = function() {
		var id = originalSetInterval.apply(window, arguments);
		intervals.push(id);
		return id;
	};
	window.setTimeout = function() {
		var id = originalSetTimeout.apply(window, arguments);
		timeouts.push(id);
		return id;
	};
	try
	{
		await new Promise(function(resolve, reject) {
			completionTimer = setTimeout(function() { reject(new Error("File loader did not finish in 3 seconds")); }, 3000);
			CodeCollision.PresentGameOptions = resolve;
			var file = new File([
				"class LoadedPromptPlan extends GuardAttackExplore { static strategy = CodeCollision.Register(this); }"
			], "LoadedPromptPlan.js", { type: "text/javascript" });
			CodeCollision.LoadStrategies({ target: { files: [file] } });
		});
		assertEqual(CodeCollision.Strategies.length, 2);
		var Plan = CodeCollision.Strategies[1];
		assertEqual(Plan.label, "LoadedPromptPlan");
		["-1", "0", "1"].forEach(function(id) {
			assertEqual(new Plan().execute(promptState(id)), new GuardAttackExplore().execute(promptState(id)));
		});
		CodeCollision.Game = false;
		CodeCollision.Container = document.createElement("div");
		CodeCollision.LeaderBoard = document.createElement("div");
		CodeCollision.InGameOptions = document.createElement("div");
		CodeCollision.StartMatch(Plan, GuardAttackExplore);
		await new Promise(function(resolve, reject) {
			var deadline = Date.now() + 3000;
			function waitForStart()
			{
				if (CodeCollision.Game.timer) { resolve(); }
				else if (Date.now() > deadline) { reject(new Error("Generated strategy match did not start")); }
				else { setTimeout(waitForStart, 5); }
			}
			waitForStart();
		});
		var game = CodeCollision.Game;
		assertEqual(game.players.length, 6);
		assert(game.homeTeam.strategy === Plan);
		assert(CodeCollision.Container.contains(game.canvas));
		assert(game.timer instanceof Timer);
		game.nextMove();
		assert(game.players.every(function(player) { return Number.isFinite(player.vx) && Number.isFinite(player.vy); }));
	}
	finally
	{
		if (CodeCollision.Game && CodeCollision.Game !== previousGame && CodeCollision.Game.timer) { CodeCollision.Game.stop(); }
		clearTimeout(completionTimer);
		intervals.forEach(function(id) { clearInterval(id); });
		timeouts.forEach(function(id) { clearTimeout(id); });
		window.setInterval = originalSetInterval;
		window.setTimeout = originalSetTimeout;
		CodeCollision.GameType = previousType;
		CodeCollision.Strategies = previousStrategies;
		CodeCollision.Editor = previousEditor;
		CodeCollision.PresentGameOptions = previousPresent;
		CodeCollision.Game = previousGame;
		CodeCollision.Container = previousContainer;
		CodeCollision.LeaderBoard = previousLeaderBoard;
		CodeCollision.InGameOptions = previousOptions;
		document.querySelectorAll("script").forEach(function(script) {
			if (!existingScripts.has(script) && script.textContent.indexOf("LoadedPromptPlan") !== -1) { script.remove(); }
		});
	}
});
