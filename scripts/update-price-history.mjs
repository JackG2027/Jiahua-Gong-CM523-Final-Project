import { readFile, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";

// Adds price history that Steam's own store page does not show: the
// lowest price ever recorded across major PC stores, and when. Data
// comes from CheapShark's free API (https://www.cheapshark.com). Free
// games are skipped. Today's deals are left out on purpose: they change
// daily, so a saved copy would soon show sales that have ended.
//
// Run with: node scripts/update-price-history.mjs

const gamesFile = new URL("../data/games.json", import.meta.url);
const apiBase = "https://www.cheapshark.com/api/1.0";

// CheapShark asks every client to name itself.
const requestHeaders = { "User-Agent": "GameMatch-class-project/1.0" };

// ===== REQUEST JSON =====

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`CheapShark returned HTTP ${response.status}.`);
  }

  return response.json();
}

function toCents(price) {
  return Math.round(Number(price) * 100);
}

// ===== UPDATE PRICE HISTORY =====

async function updatePriceHistory() {
  const games = JSON.parse(await readFile(gamesFile, "utf8"));
  const checkedAt = new Date().toISOString().slice(0, 10);

  // Step 1: find each paid game's CheapShark ID from its Steam app ID.
  const paidGames = games.filter((game) => game.isFree === false);
  const cheapSharkIds = new Map();

  for (const game of paidGames) {
    try {
      const matches = await fetchJson(
        `${apiBase}/games?steamAppID=${game.id}`
      );
      const match = matches.find((item) => item.steamAppID === String(game.id));

      if (match) {
        cheapSharkIds.set(match.gameID, game);
      } else {
        console.error(`No CheapShark listing for ${game.name}.`);
      }
    } catch (error) {
      console.error(`Could not look up ${game.name}: ${error.message}`);
    }

    // Stay well inside CheapShark's rate limit.
    await setTimeout(1100);
  }

  // Step 2: read price history in batches (CheapShark allows 25 IDs).
  const ids = [...cheapSharkIds.keys()];
  let updated = 0;

  for (let start = 0; start < ids.length; start += 25) {
    const batch = ids.slice(start, start + 25);
    const details = await fetchJson(`${apiBase}/games?ids=${batch.join(",")}`);

    for (const id of batch) {
      const game = cheapSharkIds.get(id);
      const entry = details[id];
      const lowest = entry?.cheapestPriceEver;

      if (!lowest) {
        console.error(`No price history for ${game.name}.`);
        continue;
      }

      game.priceHistory = {
        lowestCents: toCents(lowest.price),
        lowestDate: new Date(lowest.date * 1000).toISOString().slice(0, 10),
        checkedAt,
        source: "CheapShark"
      };
      updated += 1;
    }

    await setTimeout(1100);
  }

  await writeFile(gamesFile, JSON.stringify(games, null, 2) + "\n", "utf8");
  console.log(`Price history: ${updated} of ${paidGames.length} paid games.`);
}

updatePriceHistory().catch((error) => {
  console.error(`Could not update price history: ${error.message}`);
  process.exitCode = 1;
});
