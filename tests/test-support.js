var CodeCollision = {
	finishCount: 0,
	registeredGames: [],
	GetIsFullScreen: function() { return false; },
	Register: function(strategyType) { strategyType.label = strategyType.name; },
	RegisterGameLoaded: function(gameInfo) {
		this.registeredGames.push(gameInfo);
		return gameInfo;
	},
	FinishMatch: function() { this.finishCount++; },
	Log: function(error) { throw error; }
};
