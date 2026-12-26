class GuardAttackExplore extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);

	moveTo(position, target, power)
	{
		const dx = target.x - position.x;
		const dy = position.y - target.y;
		if (Math.hypot(dx, dy) < 10) {
			return { angle: 0, power: 0 };
		}
		return { angle: Math.atan2(dy, dx) * 180 / Math.PI, power: power };
	}

	execute({ id, position, field, ball, ownGoal })
	{
		switch (String(id))
		{
			case "-1":
				return this.moveTo(position, {
					x: ownGoal.topPost.x + 50,
					y: Math.max(ownGoal.topPost.y, Math.min(ownGoal.bottomPost.y, ball.y))
				}, 60);
			case "0":
				return { angle: ball.angle, power: 100 };
			case "1":
				return this.moveTo(position, {
					x: ball.x > field.width / 2 ? ball.x - 100 : field.width / 2,
					y: ball.x > field.width / 2 ? ball.y : field.height / 2
				}, 70);
		}
		throw new Error("GuardAttackExplore requires Soccer player IDs -1, 0, and 1");
	}
}
