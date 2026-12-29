function starterFixture(clipboard)
{
	var doc = document.implementation.createHTMLDocument("Starter test");
	doc.body.innerHTML = '<select id="game-choice">' +
		'<option value="">select</option>' +
		'<option value="Soccer" data-description="Soccer description" data-players="-1, 0, 1">Soccer</option>' +
		'<option value="Sumo" data-description="Sumo description" data-players="1, 2, 3">Sumo</option></select>' +
		'<p id="game-detail"></p><textarea id="strategy-description"></textarea><textarea id="prompt"></textarea>' +
		'<button id="copy-prompt"></button><p id="copy-status"></p><select id="strategy-choice"></select>' +
		'<div id="filename-container"><input id="strategy-filename"><p id="filename-hint"></p></div>' +
		'<p id="run-hint"></p><a id="run-strategy"></a>';
	PromptCollisionStarter.initialize(doc, clipboard);
	return doc;
}

function starterChange(element, value, type)
{
	element.value = value;
	element.dispatchEvent(new Event(type || "change"));
}

test("Starter prepares the selected game's prompt without inventing tactics", function() {
	var doc = starterFixture();
	var game = doc.querySelector("#game-choice");
	var description = doc.querySelector("#strategy-description");
	var prompt = doc.querySelector("#prompt");
	var copy = doc.querySelector("#copy-prompt");
	assert(copy.disabled);
	starterChange(game, "Soccer");
	assert(copy.disabled);
	assert(doc.querySelector("#game-detail").textContent.indexOf("-1, 0, 1") !== -1);
	starterChange(description, "Player 1 always attacks.\nAsk me about the rest.", "input");
	assert(!copy.disabled);
	assertEqual(prompt.value,
		"Obtain the complete Prompt | Collision repository if needed: https://github.com/alishahnovin/promptcollision.git. Read AGENTS.md and AI/README.md, then inspect the core engine and selected game's specifications and source.\n\n" +
		"Game: Soccer\n\nMy strategy:\nPlayer 1 always attacks.\nAsk me about the rest.");
	starterChange(game, "Sumo");
	assert(prompt.value.indexOf("Game: Sumo") !== -1);
	assert(prompt.value.indexOf("Player 1 always attacks.") !== -1);
	starterChange(game, "");
	assert(copy.disabled);
	assertEqual(prompt.value, "");
});

test("Starter offers the Roller Derby example strategy", function() {
	var doc = starterFixture();
	var game = doc.querySelector("#game-choice");
	game.add(new Option("Roller Derby", "RollerDerby"));
	starterChange(game, "RollerDerby");
	starterChange(doc.querySelector("#strategy-choice"), "justKeepSkating.js");
	assertEqual(doc.querySelector("#run-strategy").getAttribute("href"),
		"agent-run.html?game=RollerDerby&strategy=strategies%2FRollerDerby%2FjustKeepSkating.js");
});

test("Starter creates local match links only for the selected game and valid strategy", function() {
	var doc = starterFixture();
	var game = doc.querySelector("#game-choice");
	var choice = doc.querySelector("#strategy-choice");
	var filename = doc.querySelector("#strategy-filename");
	var run = doc.querySelector("#run-strategy");
	assert(choice.disabled && run.hidden);
	starterChange(game, "Soccer");
	starterChange(choice, "GuardAttackExplore.js");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Soccer&strategy=strategies%2FSoccer%2FGuardAttackExplore.js");
	starterChange(choice, "custom");
	starterChange(filename, "../other.js", "input");
	assert(run.hidden);
	assert(doc.querySelector("#run-hint").textContent.indexOf("valid .js filename") !== -1);
	starterChange(filename, "MyPlan.js", "input");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Soccer&strategy=strategies%2FSoccer%2FMyPlan.js");
	starterChange(game, "Sumo");
	assert(run.hidden);
	assertEqual(filename.value, "");
	starterChange(choice, "RandomSumo.js");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Sumo&strategy=strategies%2FSumo%2FRandomSumo.js");
});

test("Starter copies the prepared prompt and reports clipboard failures", async function() {
	var copied;
	var doc = starterFixture({ writeText: function(text) { copied = text; return Promise.resolve(); } });
	starterChange(doc.querySelector("#game-choice"), "Soccer");
	starterChange(doc.querySelector("#strategy-description"), "Always pursue the ball.", "input");
	doc.querySelector("#copy-prompt").click();
	await Promise.resolve();
	assertEqual(copied, doc.querySelector("#prompt").value);
	assert(doc.querySelector("#copy-status").textContent.indexOf("Copied.") !== -1);

	var failed = starterFixture({ writeText: function() { return Promise.reject(new Error("Permission denied")); } });
	starterChange(failed.querySelector("#game-choice"), "Sumo");
	starterChange(failed.querySelector("#strategy-description"), "Stay in the ring.", "input");
	failed.querySelector("#copy-prompt").click();
	await Promise.resolve();
	assert(failed.querySelector("#copy-status").textContent.indexOf("Permission denied") !== -1);
	assert(failed.querySelector("#copy-status").textContent.indexOf("copy it manually") !== -1);
});

test("Starter identifies a copied prompt that changed while copying", async function() {
	var finishCopy;
	var doc = starterFixture({ writeText: function() {
		return new Promise(function(resolve) { finishCopy = resolve; });
	} });
	starterChange(doc.querySelector("#game-choice"), "Soccer");
	starterChange(doc.querySelector("#strategy-description"), "First plan.", "input");
	doc.querySelector("#copy-prompt").click();
	starterChange(doc.querySelector("#strategy-description"), "Updated plan.", "input");
	finishCopy();
	await Promise.resolve();
	assert(doc.querySelector("#copy-status").textContent.indexOf("earlier prompt") !== -1);
});

test("A failed suite reports test and resource failures with next steps", function() {
	return new Promise(function(resolve, reject) {
		var frame = document.createElement("iframe");
		var timer = setTimeout(function() { frame.remove(); reject(new Error("Failure fixture timed out")); }, 10000);
		frame.hidden = true;
		frame.onload = function() {
			try
			{
				var doc = frame.contentDocument;
				assertEqual(doc.title, "FAIL - Prompt | Collision tests");
				assert(doc.getElementById("summary").textContent.indexOf("2 failed") !== -1);
				assert(!doc.getElementById("next-steps").hidden);
				assert(doc.getElementById("results").textContent.indexOf("Intentional failure") !== -1);
				assert(doc.getElementById("results").textContent.indexOf("missing-test-resource.js") !== -1);
				clearTimeout(timer);
				frame.remove();
				resolve();
			}
			catch (error) { clearTimeout(timer); frame.remove(); reject(error); }
		};
		frame.src = "fixtures/failing-suite.html";
		document.body.appendChild(frame);
	});
});
