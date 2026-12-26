class RandomSoccerSML extends SoccerSMLStrategy
{
	static strategy = CodeCollision.Register(this);
	execute() {
		this.initSize(MEDIUM);
		return { angle: Math.random() * 360 - 180, power: Math.random() * 100 };
	}
}
