class FinishMatch extends RollerDerbyStrategy
{
	static strategy = CodeCollision.Register(this);
	execute()
	{
		CodeCollision.Game.homeTeam.players[0].progress = 1.2;
		return { angle: 0, power: 0 };
	}
}
