var randomBaselines = [
	{ game: "Soccer", label: "Soccer", type: RandomSoccer },
	{ game: "SoccerChess", label: "Soccer Chess", type: RandomSoccerChess },
	{ game: "SoccerSML", label: "Soccer SML", type: RandomSoccerSML },
	{ game: "CaptureTheFlag", label: "Capture the Flag", type: RandomCaptureTheFlag },
	{ game: "FloorIsLava", label: "Floor is Lava", type: RandomFloorIsLava },
	{ game: "Sumo", label: "Sumo", type: RandomSumo },
	{ game: "RollerDerby", label: "Roller Derby", type: RandomRollerDerby },
	{ game: "KingOfTheHill", label: "King of the Hill", type: RandomKingOfTheHill },
	{ game: "Crokinole", label: "Crokinole", type: RandomCrokinole }
];

test("Evaluation retains bounded immutable logs and preserves lifecycle evidence", function() {
	var evaluation = PromptCollisionEvaluation.create({ game: "Soccer", side: "home" });
	evaluation.record({ type: "started", strategy: "Sample" });
	var state = { id: "0", position: { x: 10 } };
	evaluation.record({ type: "decision", state: state, result: { angle: 90, power: 50 } });
	state.position.x = 99;
	var before = evaluation.render("Running");
	assert(before.indexOf('"x":10') !== -1 && before.indexOf('"x":99') === -1);
	for (var i = 0; i < 503; i++) { evaluation.record({ type: "decision", sequence: i }); }
	evaluation.record({ type: "error", message: "Example failure", stack: "stack details" });
	var output = evaluation.render("Failed");
	assert(output.indexOf("showing 500 of 506 events; 6 older events omitted") !== -1);
	assert(output.indexOf('"started":{"type":"started","strategy":"Sample"}') !== -1);
	assert(output.indexOf('"stack":"stack details"') !== -1);
	assert(output.indexOf("core engine bug fixes") !== -1);
	assert(output.indexOf("game engine bug fixes") !== -1);
	assert(output.indexOf("future agent instructions") !== -1);
	assert(output.indexOf("do not recommend in-game tactics") !== -1);
	assert(output.indexOf("- Core engine: no bug confirmed") !== -1);
	assert(output.indexOf("- Game engine: no bug confirmed") !== -1);
	assert(output.indexOf("- Future agent guidance:") !== -1);
});

test("Runner explains how to recover when the evaluation component is missing", function() {
	return new Promise(function(resolve, reject) {
		var frame = document.createElement("iframe");
		var timer = setTimeout(function() { frame.remove(); reject(new Error("Missing evaluation fixture timed out")); }, 10000);
		frame.hidden = true;
		frame.onload = function() {
			try
			{
				var status = frame.contentDocument.getElementById("status");
				assert(status.className === "error");
				assert(status.textContent.indexOf("Restore the complete repository") !== -1);
				clearTimeout(timer);
				frame.remove();
				resolve();
			}
			catch (error) { clearTimeout(timer); frame.remove(); reject(error); }
		};
		frame.src = "fixtures/no-evaluation.html";
		document.body.appendChild(frame);
	});
});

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
				if (verify(events, frame)) { cleanup(); resolve(); }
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
	test("Direct-file runner starts Laser Tag with decisions from both teams as " + side, function() {
		var path = encodeURIComponent("strategies/LaserTag/RandomLaserTag.js");
		return runAgentFrame("?game=LaserTag&strategy=" + path + "&side=" + side, function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (error) { throw new Error(error.message); }
			return events.some(function(event) { return event.type === "started"; }) &&
				["home", "away"].every(function(team) {
					return events.some(function(event) {
						return event.type === "decision" && event.team === team &&
							event.result.blastLaser === true && Number.isFinite(event.result.blastAngle);
					});
				});
		});
	});
});

["home", "away"].forEach(function(side) {
	test("Direct-file runner starts Laser Tag aiming example as " + side, function() {
		var path = encodeURIComponent("strategies/LaserTag/AimAtOpponents.js");
		return runAgentFrame("?game=LaserTag&strategy=" + path + "&side=" + side, function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (error) { throw new Error(error.message); }
			return events.some(function(event) { return event.type === "started"; }) &&
				events.some(function(event) { return event.type === "decision" && event.team === side && event.strategy === "AimAtOpponents"; }) &&
				events.some(function(event) { return event.type === "decision" && event.team !== side && event.strategy === "RandomLaserTag"; });
		});
	});
});

["home", "away"].forEach(function(side) {
	test("Direct-file runner starts the Volleyball example with decisions from both teams as " + side, function() {
		var path = encodeURIComponent("strategies/Volleyball/justBumpItOver.js");
		return runAgentFrame("?game=Volleyball&strategy=" + path + "&side=" + side, function(events) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (error) { throw new Error(error.message); }
			return events.some(function(event) { return event.type === "started"; }) &&
				events.some(function(event) { return event.type === "decision" && event.team === side && event.strategy === "justBumpItOver"; }) &&
				events.some(function(event) { return event.type === "decision" && event.team !== side && event.strategy === "RandomVolleyball"; });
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

["home", "away"].forEach(function(side) {
	test("Direct-file runner shows a match summary for " + side, function() {
	return runAgentFrame("?game=Soccer&strategy=tests/fixtures/Soccer/FinishMatch.js&side=" + side, function(events, frame) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (error) { throw new Error(error.message); }
		var finish = events.find(function(event) { return event.type === "finished"; });
		if (!finish) { return false; }
		assertEqual([finish.winner, finish.homeScore, finish.awayScore], ["home", 1, 0]);
		var doc = frame.contentDocument;
		assert(!doc.getElementById("summary").hidden);
		assert(doc.getElementById("game").hidden);
		assertEqual(doc.getElementById("summary-result").textContent,
			side === "home" ? "Your strategy won. Time expired." : "The random opponent won. Time expired.");
		assert(doc.getElementById("summary-home").textContent.indexOf("score 1") !== -1);
		assert(doc.getElementById("summary-away").textContent.indexOf("score 0") !== -1);
		assert(doc.getElementById("summary-assessment").textContent.indexOf("Your strategy (" + side + ")") !== -1);
		doc.getElementById("evaluation-refresh").click();
		var evaluation = doc.getElementById("evaluation-prompt").value;
		assert(evaluation.indexOf('"game":"Soccer"') !== -1);
		assert(evaluation.indexOf('"side":"' + side + '"') !== -1);
		assert(evaluation.indexOf('"type":"decision"') !== -1);
		assert(evaluation.indexOf('"type":"finished"') !== -1);
		assert(evaluation.indexOf("Visible status: Soccer match finished.") !== -1);
		return true;
	});
	});
});

test("A drawn match shows a score-based review without claiming a winner", function() {
	return runAgentFrame("?game=Soccer&strategy=tests/fixtures/Soccer/DrawMatch.js", function(events, frame) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (error) { throw new Error(error.message); }
		if (!events.some(function(event) { return event.type === "finished"; })) { return false; }
		var doc = frame.contentDocument;
		assertEqual(doc.getElementById("summary-result").textContent, "The match ended in a draw. Time expired.");
		assert(doc.getElementById("summary-assessment").textContent.indexOf("No points were scored") !== -1);
		return true;
	});
});

test("An elimination match reports surviving players instead of unused scores", function() {
	return runAgentFrame("?game=Sumo&strategy=tests/fixtures/Sumo/FinishMatch.js", function(events, frame) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (error) { throw new Error(error.message); }
		if (!events.some(function(event) { return event.type === "finished"; })) { return false; }
		var doc = frame.contentDocument;
		assertEqual(doc.getElementById("summary-result").textContent, "Your strategy won. A team was eliminated.");
		assert(doc.getElementById("summary-home").textContent.indexOf("3 players remaining") !== -1);
		assert(doc.getElementById("summary-away").textContent.indexOf("0 players remaining") !== -1);
		return true;
	});
});

test("A Roller Derby finish reports each team's best lap", function() {
	return runAgentFrame("?game=RollerDerby&strategy=tests/fixtures/RollerDerby/FinishMatch.js", function(events, frame) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (error) { throw new Error(error.message); }
		if (!events.some(function(event) { return event.type === "finished"; })) { return false; }
		var doc = frame.contentDocument;
		assertEqual(doc.getElementById("summary-result").textContent, "Your strategy won. A player completed the lap.");
		assert(doc.getElementById("summary-home").textContent.indexOf("best lap 100%") !== -1);
		assert(doc.getElementById("summary-away").textContent.indexOf("best lap 0%") !== -1);
		return true;
	});
});

test("Runner recovers a missing-query launch through the game and strategy form", function() {
	var submitted = false;
	return runAgentFrame("", function(events, frame) {
		var error = events.find(function(event) { return event.type === "error"; });
		if (!error) { return false; }
		if (!submitted)
		{
			var doc = frame.contentDocument;
			assert(!doc.getElementById("recovery").hidden);
			assertEqual(doc.getElementById("status").textContent, "Choose a game and strategy to start your match.");
			assert(doc.getElementById("recovery-help").textContent.indexOf("Select a game") !== -1);
			var game = doc.getElementById("recovery-game");
			game.value = "Soccer";
			game.dispatchEvent(new frame.contentWindow.Event("change"));
			doc.getElementById("recovery-strategy").value = "random";
			doc.getElementById("recovery-side").value = "away";
			submitted = true;
			doc.getElementById("recovery-form").requestSubmit();
			return false;
		}
		var started = events.find(function(event) { return event.type === "started"; });
		if (!started) { return false; }
		var url = new URL(frame.contentWindow.location.href);
		assertEqual([url.searchParams.get("game"), url.searchParams.get("strategy"), url.searchParams.get("side")],
			["Soccer", "strategies/Soccer/RandomSoccer.js", "away"]);
		return true;
	});
});

[
	{ name: "missing game", query: "", message: "Options: Soccer, SoccerChess, SoccerSML, CaptureTheFlag, FloorIsLava, Sumo, RollerDerby, KingOfTheHill, LaserTag, Crokinole, Volleyball" },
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
		return runAgentFrame(scenario.query, function(events, frame) {
			var error = events.find(function(event) { return event.type === "error"; });
			if (!error) { return false; }
			assert(error.message.indexOf(scenario.message) !== -1, error.message);
			var doc = frame.contentDocument;
			assert(!doc.getElementById("recovery").hidden);
			assert(doc.getElementById("recovery-help").textContent.length > 0);
			if (scenario.name === "missing file")
			{
				assertEqual(doc.getElementById("recovery-game").value, "Soccer");
				assertEqual(doc.getElementById("recovery-strategy").value, "custom");
				assertEqual(doc.getElementById("recovery-file").value, "Missing.js");
				assert(doc.getElementById("recovery-help").textContent.indexOf("exists") !== -1);
				doc.getElementById("evaluation-refresh").click();
				var evaluation = doc.getElementById("evaluation-prompt").value;
				assert(evaluation.indexOf("Could not load strategy") !== -1);
				assert(evaluation.indexOf('"type":"error"') !== -1);
				assert(evaluation.indexOf("browser console messages, test results") !== -1);
			}
			return true;
		});
	});
});
