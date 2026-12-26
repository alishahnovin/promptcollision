class ThrowingStrategy extends SoccerStrategy
{
	static strategy = CodeCollision.Register(this);
	execute() { throw new Error("Intentional strategy failure"); }
}
