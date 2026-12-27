class FinishMatch extends SumoStrategy
{
	static strategy = CodeCollision.Register(this);
	execute()
	{
		CodeCollision.Game.awayTeam.players.forEach(function(player) { player.x = 0; player.y = 0; });
		return { angle: 0, power: 0 };
	}
}
