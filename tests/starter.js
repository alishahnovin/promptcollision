function starterFixture(clipboard)
{
	var doc = document.implementation.createHTMLDocument("Starter test");
	doc.body.innerHTML = '<div data-step="splash"><button data-go="games"></button></div>' +
		'<div data-step="games"><div id="game-list"></div><button data-go="splash"></button></div>' +
		'<div data-step="rules"><h2 id="game-name"></h2><p id="game-description"></p><p id="game-objective"></p><ul id="game-rules"></ul>' +
		'<button data-go="games"></button><button id="choose-strategy" data-go="strategy"></button></div>' +
		'<div data-step="strategy"><h2 id="strategy-title"></h2><button id="back-to-rules" data-go="rules"></button>' +
		'<button aria-controls="create-panel" aria-expanded="false"></button><div id="create-panel" hidden>' +
		'<textarea id="strategy-description"></textarea><textarea id="prompt"></textarea><button id="copy-prompt"></button><p id="copy-status"></p></div>' +
		'<button aria-controls="load-panel" aria-expanded="false"></button><div id="load-panel" hidden><select id="strategy-choice"></select>' +
		'<div id="filename-container"><input id="strategy-filename"><p id="filename-hint"></p></div><p id="run-hint"></p></div>' +
		'<a id="run-strategy"></a></div>';
	PromptCollisionStarter.initialize(doc, clipboard);
	return doc;
}

function starterChange(element, value, type)
{
	element.value = value;
	element.dispatchEvent(new Event(type || "change"));
}

function starterGame(doc, key)
{
	doc.querySelector('[data-game="' + key + '"]').click();
}

function starterStep(doc)
{
	var shown = Array.from(doc.querySelectorAll("[data-step]")).filter(function(step) { return !step.hidden; });
	assertEqual(shown.length, 1, "Exactly one step is shown");
	return shown[0].dataset.step;
}

function starterLoad(doc)
{
	doc.querySelector('[aria-controls="load-panel"]').click();
}

function starterStartable(doc)
{
	var run = doc.querySelector("#run-strategy");
	return run.getAttribute("aria-disabled") !== "true" && run.hasAttribute("href");
}

test("Starter walks from splash to games, rules and strategy with named buttons", function() {
	var doc = starterFixture();
	assertEqual(starterStep(doc), "splash");
	doc.querySelector('[data-step="splash"] [data-go="games"]').click();
	assertEqual(starterStep(doc), "games");
	assertEqual(doc.querySelectorAll("#game-list button").length, Object.keys(GameInfo).length);
	starterGame(doc, "Soccer");
	assertEqual(starterStep(doc), "rules");
	doc.querySelector('[data-step="rules"] [data-go="games"]').click();
	assertEqual(starterStep(doc), "games");
	starterGame(doc, "Sumo");
	assertEqual(doc.querySelector("#game-name").textContent, "Sumo");
	assertEqual(doc.querySelector("#game-objective").textContent, GameInfo.Sumo.objective);
	assertEqual(doc.querySelectorAll("#game-rules li").length, GameInfo.Sumo.rules.length);
	assertEqual(doc.querySelector('[data-game="Sumo"]').getAttribute("aria-current"), "true");
	assert(!doc.querySelector('[data-game="Soccer"]').hasAttribute("aria-current"));
	var next = doc.querySelector("#choose-strategy");
	assertEqual(next.textContent, "Next: choose your Sumo strategy");
	next.click();
	assertEqual(starterStep(doc), "strategy");
	assertEqual(doc.querySelector("#run-strategy").textContent, "Start the Sumo match");
	var back = doc.querySelector("#back-to-rules");
	assertEqual(back.textContent, "Back to Sumo rules");
	back.click();
	assertEqual(starterStep(doc), "rules");
});

test("Starter prepares the selected game's prompt with its rules and without inventing tactics", function() {
	var doc = starterFixture();
	var description = doc.querySelector("#strategy-description");
	var prompt = doc.querySelector("#prompt");
	var copy = doc.querySelector("#copy-prompt");
	assert(copy.disabled);
	starterGame(doc, "Soccer");
	assert(copy.disabled);
	starterChange(description, "Player 1 always attacks.\nAsk me about the rest.", "input");
	assert(!copy.disabled);
	var info = GameInfo.Soccer;
	assertEqual(prompt.value,
		"Obtain the complete Prompt | Collision repository if needed: https://github.com/alishahnovin/promptcollision.git. Read AGENTS.md and AI/README.md, then inspect the core engine and selected game's specifications and source.\n\n" +
		"Game: Soccer\nPlayer IDs: -1, 0, 1\n" + info.description + "\nObjective: " + info.objective + "\nRules:\n- " + info.rules.join("\n- ") +
		"\n\nMy strategy:\nPlayer 1 always attacks.\nAsk me about the rest.");
	starterGame(doc, "Sumo");
	assert(prompt.value.indexOf("Game: Sumo") !== -1);
	assert(prompt.value.indexOf(GameInfo.Sumo.objective) !== -1);
	assert(prompt.value.indexOf("Player 1 always attacks.") !== -1);
});

test("Starter offers each game's bundled example strategy", function() {
	var doc = starterFixture();
	[["RollerDerby", "justKeepSkating.js"], ["LaserTag", "AimAtOpponents.js"]].forEach(function(example) {
		starterGame(doc, example[0]);
		starterLoad(doc);
		starterChange(doc.querySelector("#strategy-choice"), example[1]);
		assertEqual(doc.querySelector("#run-strategy").getAttribute("href"),
			"agent-run.html?game=" + example[0] + "&strategy=strategies%2F" + example[0] + "%2F" + example[1]);
	});
});

test("Starter keeps both strategy panels collapsed until one is chosen", function() {
	var doc = starterFixture();
	starterGame(doc, "Soccer");
	var create = doc.querySelector('[aria-controls="create-panel"]');
	var load = doc.querySelector('[aria-controls="load-panel"]');
	var shown = function() {
		return ["#create-panel", "#load-panel"].map(function(id) { return !doc.querySelector(id).hidden; });
	};
	assertEqual(shown().join(), "false,false");
	create.click();
	assertEqual(shown().join(), "true,false");
	load.click();
	assertEqual(shown().join(), "false,true");
	assertEqual(create.getAttribute("aria-expanded"), "false");
	starterChange(doc.querySelector("#strategy-choice"), "RandomSoccer.js");
	assert(starterStartable(doc));
	load.click();
	assertEqual(shown().join(), "false,false");
	assert(!starterStartable(doc), "Start is not offered while the chosen strategy is out of view");
	load.click();
	assert(starterStartable(doc));
	starterGame(doc, "Sumo");
	assertEqual(shown().join(), "false,false");
});

test("Starter creates local match links only for the selected game and valid strategy", function() {
	var doc = starterFixture();
	var choice = doc.querySelector("#strategy-choice");
	var filename = doc.querySelector("#strategy-filename");
	var run = doc.querySelector("#run-strategy");
	starterGame(doc, "Soccer");
	starterLoad(doc);
	assert(!starterStartable(doc));
	starterChange(choice, "GuardAttackExplore.js");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Soccer&strategy=strategies%2FSoccer%2FGuardAttackExplore.js");
	starterChange(choice, "custom");
	starterChange(filename, "../other.js", "input");
	assert(!starterStartable(doc));
	assert(doc.querySelector("#run-hint").textContent.indexOf("valid .js filename") !== -1);
	starterChange(filename, "MyPlan.js", "input");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Soccer&strategy=strategies%2FSoccer%2FMyPlan.js");
	// Going back and picking the same game keeps the choice; another game clears it.
	starterGame(doc, "Soccer");
	assertEqual(filename.value, "MyPlan.js");
	starterGame(doc, "Sumo");
	assert(!starterStartable(doc));
	assertEqual(filename.value, "");
	starterLoad(doc);
	starterChange(choice, "RandomSumo.js");
	assertEqual(run.getAttribute("href"), "agent-run.html?game=Sumo&strategy=strategies%2FSumo%2FRandomSumo.js");
});

test("Starter copies the prepared prompt and reports clipboard failures", async function() {
	var copied;
	var doc = starterFixture({ writeText: function(text) { copied = text; return Promise.resolve(); } });
	starterGame(doc, "Soccer");
	starterChange(doc.querySelector("#strategy-description"), "Always pursue the ball.", "input");
	doc.querySelector("#copy-prompt").click();
	await Promise.resolve();
	assertEqual(copied, doc.querySelector("#prompt").value);
	assert(doc.querySelector("#copy-status").textContent.indexOf("Copied.") !== -1);

	var failed = starterFixture({ writeText: function() { return Promise.reject(new Error("Permission denied")); } });
	starterGame(failed, "Sumo");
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
	starterGame(doc, "Soccer");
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
