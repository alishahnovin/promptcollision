class InvalidFieldStrategy extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);
	execute = () => ({ angle: 0, power: 101 });
}
