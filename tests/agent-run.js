var randomBaselines = [
	{ game: "Soccer", label: "Soccer", type: RandomSoccer },
	{ game: "SoccerChess", label: "Soccer Chess", type: RandomSoccerChess },
	{ game: "SoccerSML", label: "Soccer SML", type: RandomSoccerSML },
	{ game: "CaptureTheFlag", label: "Capture the Flag", type: RandomCaptureTheFlag },
	{ game: "FloorIsLava", label: "Floor is Lava", type: RandomFloorIsLava },
	{ game: "Sumo", label: "Sumo", type: RandomSumo }
];

randomBaselines.forEach(function(baseline) {
	test(baseline.label + " random baseline registers and samples angle and power independently", function() {
		withRegistry(baseline.label, function() {
			CodeCollision.Register(baseline.type);
			assertEqual(CodeCollision.Strategies.length, 1);
		});
		var original = Math.random;
		var samples = [0, 0.5, 0.5, 0.99];
		try {
			Math.random = function() { return samples.shift(); };
			var plan = new baseline.type();
			assertEqual(plan.execute(), { angle: -180, power: 50 });
			assertEqual(plan.execute(), { angle: 0, power: 99 });
			assertEqual(samples.length, 0);
			if (baseline.game === "SoccerSML") { assertEqual(plan.size, MEDIUM); }
		}
		finally { Math.random = original; }
	});
});

function runAgentFrame(query, verify)
{
	return new Promise(function(resolve, reject) {
		var frame = document.createElement("iframe");
		var events = [];
		var timeout = setTimeout(function() {
			cleanup();
			reject(new Error("Agent run timed out; events: " + JSON.stringify(events)));
		}, 15000);
		function cleanup()
		{
			clearTimeout(timeout);
			window.removeEventListener("message", receive);
			frame.remove();
		}
		function receive(event)
		{
			if (event.source !== frame.contentWindow || !event.data ||
				event.data.source !== "prompt-collision-agent-run") { return; }
			events.push(event.data);
			try
			{
				if (verify(events)) { cleanup(); resolve(); }
			}
			catch (error) { cleanup(); reject(error); }
		}
		window.addEventListener("message", receive);
		frame.hidden = true;
		frame.src = "../agent-run.html" + query;
		document.body.appendChild(frame);
	});
}

randomBaselines.forEach(function(baseline) {
	test("Direct-file runner starts " + baseline.label + " and logs a real decision", function() {
		var file = "strategies/" + baseline.game + "/Random" + baseline.game + ".js";
		return runAgentFrame("?game=" + baseline.game + "&strategy=" + encodeURIComponent(file), function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (error) { throw new Error(error.message); }
			var started = events.some(function(event) { return event.type === "started"; });
			var decision = events.find(function(event) { return event.type === "decision"; });
			if (decision) { assertStrategyResult(decision.result); }
			return started && !!decision;
		});
	});
});

["home", "away"].forEach(function(side) {
	test("Direct-file runner executes the example as " + side + " against the random opponent", function() {
		var path = encodeURIComponent("strategies/Soccer/GuardAttackExplore.js");
		return runAgentFrame("?game=Soccer&strategy=" + path + "&side=" + side, function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (error) { throw new Error(error.message); }
			return events.some(function(event) { return event.type === "started"; }) &&
				events.some(function(event) {
					return event.type === "decision" && event.team === side && event.strategy === "GuardAttackExplore";
				}) &&
				events.some(function(event) {
					return event.type === "decision" && event.team !== side && event.strategy === "RandomSoccer";
				});
		});
	});
});

test("Direct-file runner reports the winner and scores when the game ends", function() {
	return runAgentFrame("?game=Soccer&strategy=tests/fixtures/Soccer/FinishMatch.js", function(events) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (error) { throw new Error(error.message); }
		var finish = events.find(function(event) { return event.type === "finished"; });
		if (!finish) { return false; }
		assertEqual([finish.winner, finish.homeScore, finish.awayScore], ["home", 1, 0]);
		return true;
	});
});

[
	{ name: "missing game", query: "", message: "Options: Soccer, SoccerChess, SoccerSML, CaptureTheFlag, FloorIsLava, Sumo" },
	{ name: "unknown game", query: "?game=__proto__", message: "Choose a game" },
	{ name: "missing strategy", query: "?game=Soccer", message: "Provide a repository-relative strategy" },
	{ name: "invalid path", query: "?game=Soccer&strategy=../other.js", message: "Strategy path must" },
	{ name: "invalid side", query: "?game=Soccer&strategy=strategies/Soccer/RandomSoccer.js&side=left", message: "side must" },
	{ name: "empty side", query: "?game=Soccer&strategy=strategies/Soccer/RandomSoccer.js&side=", message: "side must" },
	{ name: "missing file", query: "?game=Soccer&strategy=strategies/Soccer/Missing.js", message: "Could not load strategy" },
	{ name: "incompatible class", query: "?game=Soccer&strategy=tests/fixtures/Soccer/WrongBase.js", message: "register exactly one" },
	{ name: "invalid output", query: "?game=Soccer&strategy=tests/fixtures/Soccer/InvalidResult.js", message: "returned invalid angle or power" },
	{ name: "invalid output from a class-field method", query: "?game=Soccer&strategy=tests/fixtures/Soccer/InvalidFieldStrategy.js", message: "returned invalid angle or power" },
	{ name: "strategy exception", query: "?game=Soccer&strategy=tests/fixtures/Soccer/ThrowingStrategy.js", message: "Intentional strategy failure" }
].forEach(function(scenario) {
	test("Direct-file runner reports " + scenario.name, function() {
		return runAgentFrame(scenario.query, function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (!error) { return false; }
			assert(error.message.indexOf(scenario.message) !== -1, error.message);
			return true;
		});
	});
});
