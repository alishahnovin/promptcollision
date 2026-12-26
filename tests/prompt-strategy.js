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
