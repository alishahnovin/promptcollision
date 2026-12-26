class FinishMatch extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);
	execute()
	{
		CodeCollision.Game.homeTeam.score = 1;
		CodeCollision.Game.timer.hasTimedOut = true;
		return { angle: 0, power: 0 };
	}
}
