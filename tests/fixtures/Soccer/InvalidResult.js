class InvalidResult extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);
	execute() { return { angle: 0, power: 101 }; }
}
