var PromptCollisionStarter = (function() {
	"use strict";

	function initialize(root, clipboard)
	{
		var game = root.querySelector("#game-choice");
		var detail = root.querySelector("#game-detail");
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

		function updatePrompt()
		{
			var text = description.value.trim();
			var option = game.options[game.selectedIndex];
			var ready = !!game.value && !!text;
			prompt.value = ready ?
				"Obtain the complete Prompt | Collision repository if needed: https://github.com/alishahnovin/promptcollision.git. Read AGENTS.md and AI/README.md, then inspect the core engine and selected game's specifications and source.\n\n" +
				"Game: " + option.textContent.trim() + "\n\nMy strategy:\n" + text : "";
			copy.disabled = !ready;
			copyStatus.textContent = "";
		}

		function updateRun()
		{
			var custom = strategy.value === "custom";
			filenameContainer.hidden = !custom;
			var name = custom ? filename.value.trim() : strategy.value;
			var valid = !!game.value && /^[A-Za-z0-9_-]+\.js$/.test(name);
			filenameHint.textContent = "Save the file directly in strategies/" + game.value + "/ using letters, numbers, hyphens, or underscores.";
			run.hidden = !valid;
			if (valid)
			{
				run.href = "agent-run.html?game=" + encodeURIComponent(game.value) +
					"&strategy=" + encodeURIComponent("strategies/" + game.value + "/" + name);
				runHint.textContent = "Ready to open a local match against the random baseline.";
			}
			else
			{
				run.removeAttribute("href");
				runHint.textContent = custom && filename.value ? "Enter a valid .js filename." : "Select a game and strategy to open a match.";
			}
		}

		function updateGame()
		{
			var option = game.options[game.selectedIndex];
			detail.hidden = !game.value;
			detail.textContent = game.value ? option.dataset.description + " Player IDs: " + option.dataset.players + "." : "";
			strategy.replaceChildren();
			var placeholder = root.createElement("option");
			placeholder.value = "";
			placeholder.textContent = game.value ? "select a strategy" : "select a game first";
			strategy.appendChild(placeholder);
			strategy.disabled = !game.value;
			if (game.value)
			{
				var random = root.createElement("option");
				random.value = "Random" + game.value + ".js";
				random.textContent = "random baseline";
				strategy.appendChild(random);
				if (game.value === "Soccer")
				{
					var example = root.createElement("option");
					example.value = "GuardAttackExplore.js";
					example.textContent = "guard / attack / explore example";
					strategy.appendChild(example);
				}
				if (game.value === "RollerDerby")
				{
					var skater = root.createElement("option");
					skater.value = "justKeepSkating.js";
					skater.textContent = "just keep skating example";
					strategy.appendChild(skater);
				}
				if (game.value === "KingOfTheHill")
				{
					var challenger = root.createElement("option");
					challenger.value = "justGoForTheCrown.js";
					challenger.textContent = "just go for the crown example";
					strategy.appendChild(challenger);
				}
				if (game.value === "Crokinole")
				{
					var shooter = root.createElement("option");
					shooter.value = "justGoForTheHole.js";
					shooter.textContent = "just go for the hole example";
					strategy.appendChild(shooter);
				}
				if (game.value === "LaserTag")
				{
					var aimer = root.createElement("option");
					aimer.value = "AimAtOpponents.js";
					aimer.textContent = "aim at clear opponents example";
					strategy.appendChild(aimer);
				}
				var custom = root.createElement("option");
				custom.value = "custom";
				custom.textContent = "my strategy file";
				strategy.appendChild(custom);
			}
			filename.value = "";
			updatePrompt();
			updateRun();
		}

		game.addEventListener("change", updateGame);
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
		updateGame();
	}

	return { initialize: initialize };
})();
