class DrawMatch extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);
	execute()
	{
		CodeCollision.Game.timer.hasTimedOut = true;
		return { angle: 0, power: 0 };
	}
}
