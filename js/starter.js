var PromptCollisionStarter = (function() {
	"use strict";

	var examples = {
		Soccer: { file: "GuardAttackExplore.js", label: "guard / attack / explore example" },
		RollerDerby: { file: "justKeepSkating.js", label: "just keep skating example" },
		KingOfTheHill: { file: "justGoForTheCrown.js", label: "just go for the crown example" },
		Crokinole: { file: "justGoForTheHole.js", label: "just go for the hole example" },
		LaserTag: { file: "AimAtOpponents.js", label: "aim at clear opponents example" },
		Volleyball: { file: "justBumpItOver.js", label: "just bump it over example" }
	};

	function initialize(root, clipboard)
	{
		var selected = "";
		var steps = root.querySelectorAll("[data-step]");
		var gameList = root.querySelector("#game-list");
		var chooseStrategy = root.querySelector("#choose-strategy");
		var backToRules = root.querySelector("#back-to-rules");
		var gameName = root.querySelector("#game-name");
		var gameDescription = root.querySelector("#game-description");
		var gameObjective = root.querySelector("#game-objective");
		var gameRules = root.querySelector("#game-rules");
		var strategyTitle = root.querySelector("#strategy-title");
		var description = root.querySelector("#strategy-description");
		var prompt = root.querySelector("#prompt");
		var copy = root.querySelector("#copy-prompt");
		var copyStatus = root.querySelector("#copy-status");
		var strategy = root.querySelector("#strategy-choice");
		var filenameContainer = root.querySelector("#filename-container");
		var filename = root.querySelector("#strategy-filename");
		var filenameHint = root.querySelector("#filename-hint");
		var runHint = root.querySelector("#run-hint");
		var run = root.querySelector("#run-strategy");
		var toggles = root.querySelectorAll("[aria-controls]");
		var loadPanel = root.querySelector("#load-panel");

		// Opening one strategy panel closes the other.
		function expand(id)
		{
			toggles.forEach(function(toggle) {
				var panel = root.querySelector("#" + toggle.getAttribute("aria-controls"));
				panel.hidden = panel.id !== id;
				toggle.setAttribute("aria-expanded", String(!panel.hidden));
			});
			updateRun();
		}

		function show(name)
		{
			steps.forEach(function(step) {
				step.hidden = step.dataset.step !== name;
				if (!step.hidden)
				{
					var heading = step.querySelector("[tabindex]");
					if (heading) { heading.focus(); }
				}
			});
		}

		function element(tag, text)
		{
			var created = root.createElement(tag);
			created.textContent = text;
			return created;
		}

		function updatePrompt()
		{
			var text = description.value.trim();
			var info = GameInfo[selected];
			var ready = !!info && !!text;
			prompt.value = ready ?
				"Obtain the complete Prompt | Collision repository if needed: https://github.com/alishahnovin/promptcollision.git. Read AGENTS.md and AI/README.md, then inspect the core engine and selected game's specifications and source.\n\n" +
				"Game: " + info.name + "\nPlayer IDs: " + info.players + "\n" + info.description + "\nObjective: " + info.objective +
				"\nRules:\n- " + info.rules.join("\n- ") + "\n\nMy strategy:\n" + text : "";
			copy.disabled = !ready;
			copyStatus.textContent = "";
		}

		function updateRun()
		{
			var custom = strategy.value === "custom";
			filenameContainer.hidden = !custom;
			var name = custom ? filename.value.trim() : strategy.value;
			var valid = !!selected && /^[A-Za-z0-9_-]+\.js$/.test(name);
			filenameHint.textContent = "Save the file directly in strategies/" + selected + "/ using letters, numbers, hyphens, or underscores.";
			if (valid && !loadPanel.hidden)
			{
				run.removeAttribute("aria-disabled");
				run.href = "agent-run.html?game=" + encodeURIComponent(selected) +
					"&strategy=" + encodeURIComponent("strategies/" + selected + "/" + name);
				runHint.textContent = "Ready to start a local match against the random baseline.";
			}
			else
			{
				run.setAttribute("aria-disabled", "true");
				run.removeAttribute("href");
				runHint.textContent = custom && filename.value && !valid ? "Enter a valid .js filename." : "Select a strategy to start a match.";
			}
		}

		function addStrategy(value, label)
		{
			var option = element("option", label);
			option.value = value;
			strategy.appendChild(option);
		}

		function chooseGame(key)
		{
			if (key !== selected)
			{
				selected = key;
				var info = GameInfo[key];
				gameName.textContent = info.name;
				gameDescription.textContent = info.description;
				gameObjective.textContent = info.objective;
				gameRules.replaceChildren();
				info.rules.forEach(function(rule) { gameRules.appendChild(element("li", rule)); });
				strategyTitle.textContent = info.name + ": your strategy";
				chooseStrategy.textContent = "Next: choose your " + info.name + " strategy";
				backToRules.textContent = "Back to " + info.name + " rules";
				run.textContent = "Start the " + info.name + " match";
				strategy.replaceChildren();
				addStrategy("", "select a strategy");
				addStrategy("Random" + key + ".js", "random baseline");
				if (examples[key]) { addStrategy(examples[key].file, examples[key].label); }
				addStrategy("custom", "my strategy file");
				filename.value = "";
				updatePrompt();
				expand("");
				gameList.querySelectorAll("button").forEach(function(card) {
					if (card.dataset.game === key) { card.setAttribute("aria-current", "true"); }
					else { card.removeAttribute("aria-current"); }
				});
			}
			show("rules");
		}

		Object.keys(GameInfo).forEach(function(key) {
			var card = element("button", "");
			card.type = "button";
			card.className = "game-card";
			card.dataset.game = key;
			card.append(element("strong", GameInfo[key].name), element("span", GameInfo[key].summary));
			card.addEventListener("click", function() { chooseGame(key); });
			gameList.insertBefore(card, gameList.querySelector(".build-card"));
		});
		root.querySelectorAll("[data-go]").forEach(function(button) {
			button.addEventListener("click", function() { show(button.dataset.go); });
		});
		toggles.forEach(function(toggle) {
			toggle.addEventListener("click", function() {
				expand(toggle.getAttribute("aria-expanded") === "true" ? "" : toggle.getAttribute("aria-controls"));
			});
		});
		description.addEventListener("input", updatePrompt);
		strategy.addEventListener("change", updateRun);
		filename.addEventListener("input", updateRun);
		copy.addEventListener("click", async function() {
			var text = prompt.value;
			try
			{
				if (!clipboard || !clipboard.writeText) { throw new Error("Clipboard access is unavailable"); }
				await clipboard.writeText(text);
				copyStatus.textContent = text === prompt.value ? "Copied. Paste the prompt into your coding agent." :
					"An earlier prompt was copied. Copy the updated prompt again.";
			}
			catch (error)
			{
				prompt.focus();
				prompt.select();
				var message = error && error.message ? error.message : String(error);
				copyStatus.textContent = "Could not copy: " + message + ". The prompt is selected; copy it manually.";
			}
		});
		updatePrompt();
		updateRun();
		show("splash");
	}

	return { initialize: initialize };
})();
