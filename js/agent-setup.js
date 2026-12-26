var agentStartupErrors = [];
window.addEventListener("error", function(event) {
	agentStartupErrors.push(event.error || new Error("Failed to load " + (event.target.src || event.message)));
}, true);

Object.keys(CodeCollision.GameTypes).forEach(function(label) {
	CodeCollision.RegisterGameType(label, CodeCollision.GameTypes[label]);
});
CodeCollision.IsDemo = true;
