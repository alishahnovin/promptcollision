function promptState(id)
{
	return {
		id: id,
		position: { x: 200, y: 350 },
		field: { width: 1200, height: 700 },
		ball: { x: 800, y: 350, angle: 25, distance: 600 },
		ownGoal: { topPost: { x: 0, y: 250 }, bottomPost: { x: 0, y: 450 } }
	};
}

test("Prompt strategy defender covers the goal mouth instead of chasing the ball", function() {
	var state = promptState("-1");
	state.ball.y = 100;
	var result = new GuardAttackExplore().execute(state);
	assertClose(result.angle, Math.atan2(100, -150) * 180 / Math.PI, 1e-10);
	assertEqual(result.power, 60);
	state.position = { x: 50, y: 250 };
	assertEqual(new GuardAttackExplore().execute(state).power, 0);
});

test("Prompt strategy attacker always follows the ball at full power", function() {
	var state = promptState("0");
	assertEqual(new GuardAttackExplore().execute(state), { angle: 25, power: 100 });
	state.ball.angle = -150;
	assertEqual(new GuardAttackExplore().execute(state), { angle: -150, power: 100 });
});

test("Prompt strategy explorer switches between support and midfield", function() {
	var strategy = new GuardAttackExplore();
	var state = promptState("1");
	state.ball.y = 150;
	assertClose(strategy.execute(state).angle, Math.atan2(200, 500) * 180 / Math.PI, 1e-10);
	state.ball.x = 300;
	assertEqual(strategy.execute(state), { angle: 0, power: 70 });
	state.position = { x: 600, y: 350 };
	assertEqual(strategy.execute(state).power, 0);
});

test("Prompt strategy preserves all roles through the real home and away adapters", function() {
	var game = createGame(SoccerGame, GuardAttackExplore);
	game.ball.x = game.width / 2;
	game.ball.y = game.height / 2;
	["-1", "0", "1"].forEach(function(id) {
		var home = game.homeTeam.players.filter(function(player) { return player.id === id; })[0];
		var away = game.awayTeam.players.filter(function(player) { return player.id === id; })[0];
		var homeVector = home.setDirection();
		var awayVector = away.setDirection();
		assertClose(homeVector.vx, -awayVector.vx, 1e-10, id + " mirrored horizontal velocity");
		assertClose(homeVector.vy, awayVector.vy, 1e-10, id + " same vertical velocity");
		assertClose(Math.hypot(homeVector.vx, homeVector.vy), id === "-1" ? 6 : id === "0" ? 10 : 7, 1e-10);
	});
});

test("Prompt defender clamps coverage at both posts and follows in-mouth ball height", function() {
	var strategy = new GuardAttackExplore();
	[100, 300, 600].forEach(function(ballY) {
		var state = promptState("-1");
		state.ball.y = ballY;
		var targetY = ballY < 250 ? 250 : ballY > 450 ? 450 : ballY;
		var result = strategy.execute(state);
		assertClose(result.angle, Math.atan2(350 - targetY, -150) * 180 / Math.PI, 1e-10);
		assertEqual(result.power, 60);
	});
});

test("Prompt explorer covers midfield at the switching boundary and supports just beyond it", function() {
	var state = promptState("1");
	state.ball.x = 600;
	state.ball.y = 100;
	assertEqual(new GuardAttackExplore().execute(state), { angle: 0, power: 70 });
	state.ball.x = 601;
	assertClose(new GuardAttackExplore().execute(state).angle, Math.atan2(250, 301) * 180 / Math.PI, 1e-10);
});

test("Prompt movement stops inside its tolerance but moves at the exact boundary", function() {
	var strategy = new GuardAttackExplore();
	assertEqual(strategy.moveTo({ x: 0, y: 0 }, { x: 9.99, y: 0 }, 70), { angle: 0, power: 0 });
	assertEqual(strategy.moveTo({ x: 0, y: 0 }, { x: 10, y: 0 }, 70), { angle: 0, power: 70 });
});

test("Prompt movement uses degree-based cardinal directions", function() {
	var strategy = new GuardAttackExplore();
	[
		{ target: { x: 20, y: 0 }, angle: 0 },
		{ target: { x: 0, y: -20 }, angle: 90 },
		{ target: { x: 0, y: 20 }, angle: -90 },
		{ target: { x: -20, y: 0 }, angle: 180 }
	].forEach(function(scenario) {
		assertClose(strategy.moveTo({ x: 0, y: 0 }, scenario.target, 70).angle, scenario.angle, 1e-10);
	});
});

test("Prompt roles accept string and numeric IDs without using collection order", function() {
	["-1", "0", "1"].forEach(function(id) {
		assertEqual(new GuardAttackExplore().execute(promptState(id)),
			new GuardAttackExplore().execute(promptState(Number(id))));
	});
});

test("Prompt strategy explicitly rejects unsupported player IDs", function() {
	["2", "", "goalkeeper", undefined, null].forEach(function(id) {
		assertThrows(function() { new GuardAttackExplore().execute(promptState(id)); },
			"requires Soccer player IDs");
	});
});

test("Prompt strategy leaves observations unchanged and returns valid movement across the board", function() {
	["-1", "0", "1"].forEach(function(id) {
		[{ x: 0, y: 0 }, { x: 600, y: 350 }, { x: 1200, y: 700 }].forEach(function(ball) {
			var state = promptState(id);
			state.ball.x = ball.x;
			state.ball.y = ball.y;
			var before = JSON.parse(JSON.stringify(state));
			Object.freeze(state.position);
			Object.freeze(state.field);
			Object.freeze(state.ball);
			Object.freeze(state.ownGoal.topPost);
			Object.freeze(state.ownGoal.bottomPost);
			Object.freeze(state.ownGoal);
			Object.freeze(state);
			assertStrategyResult(new GuardAttackExplore().execute(state));
			assertEqual(state, before);
		});
	});
});

test("Prompt roles mirror correctly for off-center scenarios, not only centered balls", function() {
	[{ x: 350, y: 100 }, { x: 850, y: 600 }].forEach(function(ball) {
		var homeGame = createGame(SoccerGame, GuardAttackExplore);
		var awayGame = createGame(SoccerGame, GuardAttackExplore);
		homeGame.ball.x = homeGame.field.x + ball.x;
		homeGame.ball.y = homeGame.field.y + ball.y;
		awayGame.ball.x = awayGame.field.x + awayGame.field.width - ball.x;
		awayGame.ball.y = awayGame.field.y + ball.y;
		["-1", "0", "1"].forEach(function(id) {
			var home = homeGame.homeTeam.players.find(function(player) { return player.id === id; });
			var away = awayGame.awayTeam.players.find(function(player) { return player.id === id; });
			var first = home.setDirection();
			var second = away.setDirection();
			assertClose(first.vx, -second.vx, 1e-10, id + " horizontal");
			assertClose(first.vy, second.vy, 1e-10, id + " vertical");
		});
	});
});
