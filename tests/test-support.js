var startupErrors = [];
window.addEventListener("error", function(event) {
	startupErrors.push(event.error || new Error("Failed to load " + (event.target.src || event.message)));
}, true);

Object.keys(CodeCollision.GameTypes).forEach(function(label) {
	CodeCollision.RegisterGameType(label, CodeCollision.GameTypes[label]);
});
CodeCollision.GameType = CodeCollision.GameTypes["Soccer"];
CodeCollision.IsDemo = true;
CodeCollision.finishCount = 0;
CodeCollision.FinishMatch = function() { this.finishCount++; };
CodeCollision.Log = function(error) { throw error; };
