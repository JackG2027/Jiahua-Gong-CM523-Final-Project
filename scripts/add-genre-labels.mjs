import { readFile, writeFile } from "node:fs/promises";

const gamesFile = new URL("../data/games.json", import.meta.url);

const labelsById = {
  620: ["First-person puzzle", "Platformer"],
  400: ["First-person puzzle", "Platformer"],
  383870: ["Adventure", "Exploration", "Story-rich"],
  632470: ["RPG", "Detective", "Story-rich"],
  1055540: ["Adventure", "Exploration", "Platformer"],
  413150: ["Farming sim", "Life sim", "RPG"],
  548430: ["FPS", "Co-op shooter"],
  1145360: ["Action RPG", "Roguelite"],
  730: ["FPS", "Tactical shooter"],
  291550: ["Fighting", "Platform fighter"],
  431240: ["Sports", "Mini golf"],
  728880: ["Cooking", "Party game", "Time management"],
  1455840: ["Puzzle", "Tile placement"],
  753640: ["Adventure", "Exploration", "Mystery"],
  1290000: ["Simulation", "Cleaning sim"],
  105600: ["Sandbox", "Survival", "Action-adventure"],
  1135690: ["Puzzle", "Simulation"],
  433340: ["Farming sim", "Adventure"],
  2707930: ["Life sim", "Social MMO"],
  1794680: ["Bullet heaven", "Roguelite"],
  632360: ["Third-person shooter", "Roguelite"],
  550: ["FPS", "Co-op shooter", "Horror"],
  204360: ["Beat 'em up", "Action RPG"],
  1361510: ["Beat 'em up", "Arcade"],
  570: ["MOBA", "Strategy"],
  440: ["FPS", "Class-based shooter"],
  207140: ["Racing", "Platformer"],
  386940: ["Party game", "Platformer"],
  264710: ["Survival", "Exploration", "Crafting"],
  1332010: ["Adventure", "Puzzle"],
  501300: ["Narrative adventure", "Exploration"],
  1426210: ["Puzzle-platformer", "Adventure"],
  1966720: ["Co-op horror", "Survival"],
  739630: ["Co-op horror", "Investigation"],
  892970: ["Survival", "Exploration", "Crafting"],
  1086940: ["RPG", "Story-rich", "Turn-based"],
  1621690: ["Sandbox", "Mining", "Crafting"],
  972660: ["Management", "Adventure", "Story-rich"],
  1127500: ["Puzzle", "City builder"],
  477160: ["Physics puzzle", "Platformer"],
  1942280: ["Arena shooter", "Roguelite"],
  285900: ["Party game", "Brawler"],
  526870: ["Factory builder", "Exploration", "Automation"],
  427520: ["Factory builder", "Automation", "Strategy"],
  255710: ["City builder", "Management"],
  1677740: ["Party royale", "Platformer"],
  437920: ["Puzzle", "Party game", "Physics"],
  736260: ["Puzzle", "Logic"],
  1003590: ["Puzzle", "Rhythm"],
  1714040: ["Auto battler", "Strategy"],
  774171: ["Rhythm", "Arcade"],
  2420510: ["Bullet heaven", "Roguelite"],
  2881650: ["Co-op horror", "Comedy"],
  341800: ["Puzzle", "Party game"],
  1071870: ["Co-op puzzle", "Platformer"],
  2325290: ["Social adventure", "Exploration"],
  880940: ["Party game", "Board game"],
  3241660: ["Co-op horror", "Physics"],
  1435790: ["Escape room", "Puzzle"]
};

async function addGenreLabels() {
  const games = JSON.parse(await readFile(gamesFile, "utf8"));

  if (!Array.isArray(games)) {
    throw new Error("games.json must contain an array of games.");
  }

  let addedCount = 0;

  for (const game of games) {
    const hasLabels = Array.isArray(game.genres) && game.genres.some((name) => {
      return typeof name === "string" && name.trim() !== "";
    });

    if (hasLabels) {
      continue;
    }

    const labels = labelsById[game.id];

    if (labels) {
      game.genres = labels;
      addedCount += 1;
    }
  }

  if (addedCount > 0) {
    await writeFile(
      gamesFile,
      JSON.stringify(games, null, 2) + "\n",
      "utf8"
    );
  }

  console.log(`Added curated genre labels to ${addedCount} games.`);
}

addGenreLabels().catch((error) => {
  console.error(`Could not add genre labels: ${error.message}`);
  process.exitCode = 1;
});