class RandomFloorIsLava extends FloorIsLavaStrategy
{
	static strategy = CodeCollision.Register(this);
	execute() { return { angle: Math.random() * 360 - 180, power: Math.random() * 100 }; }
}
