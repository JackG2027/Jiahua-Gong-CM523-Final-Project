import { readFile, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";

const gamesFile = new URL("../data/games.json", import.meta.url);

// ===== REQUEST JSON =====

async function fetchJson(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`Steam returned HTTP ${response.status}.`);
  }

  return response.json();
}

// ===== UPDATE REVIEWS =====

async function updateReviewData(game) {
  const url = new URL(
    "https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/"
  );

  url.searchParams.set("input_json", JSON.stringify({
    appid: game.id,
    languages: ["all"],
    review_type: 0,
    purchase_type: 1,
    num_per_page: 1
  }));

  const data = await fetchJson(url);
  const summary = data.response?.query_summary;

  if (
    !Number.isInteger(summary?.total_reviews) ||
    summary.total_reviews < 0 ||
    typeof summary.review_score_desc !== "string" ||
    summary.review_score_desc.trim() === ""
  ) {
    throw new Error("Steam did not return valid review information.");
  }

  game.reviewCount = summary.total_reviews;
  game.reviewLabel = summary.review_score_desc;
  game.reviewsCheckedAt = new Date().toISOString().slice(0, 10);
  game.reviewScope = "All languages, all purchase types";
}

// ===== UPDATE STORE INFORMATION =====

async function updateStoreData(game) {
  const url = new URL("https://store.steampowered.com/api/appdetails");

  url.searchParams.set("appids", game.id);
  url.searchParams.set("cc", "us");
  url.searchParams.set("l", "english");

  const data = await fetchJson(url);
  const entry = data[game.id];
  const details = entry?.data;

  if (
    entry?.success !== true ||
    !Array.isArray(details?.developers) ||
    !Array.isArray(details?.genres)
  ) {
    throw new Error("Steam did not return valid store information.");
  }

  const checkedAt = new Date().toISOString().slice(0, 10);

  const developers = details.developers.filter((name) => {
    return typeof name === "string" && name.trim() !== "";
  });

  const steamGenres = details.genres
    .map((genre) => genre?.description)
    .filter((name) => {
      return typeof name === "string" && name.trim() !== "";
    });

  if (developers.length === 0 || steamGenres.length === 0) {
    throw new Error("Steam returned incomplete developer or genre information.");
  }

  game.developers = developers;
  game.steamGenres = steamGenres;
  game.storeCheckedAt = checkedAt;

  const price = details.price_overview;

  if (details.is_free === true) {
    game.isFree = true;
    game.priceCents = 0;
  } else if (
    details.is_free === false &&
    price?.currency === "USD" &&
    Number.isInteger(price.final) &&
    price.final >= 0
  ) {
    game.isFree = false;
    game.priceCents = price.final;
  } else {
    // Keep any previous price and its original checked date.
    return false;
  }

  game.priceCurrency = "USD";
  game.priceCountry = "US";
  game.priceCheckedAt = checkedAt;

  return true;
}

// ===== UPDATE THE COLLECTION =====

async function updateGames() {
  const games = JSON.parse(await readFile(gamesFile, "utf8"));

  if (!Array.isArray(games)) {
    throw new Error("games.json must contain an array of games.");
  }

  let reviewsUpdated = 0;
  let reviewsFailed = 0;
  let storeUpdated = 0;
  let storeFailed = 0;
  let pricesUpdated = 0;
  let pricesUnavailable = 0;

  for (const game of games) {
    try {
      await updateReviewData(game);
      reviewsUpdated += 1;

      console.log(`Updated reviews: ${game.name}.`);
    } catch (error) {
      reviewsFailed += 1;

      console.error(
        `Kept previous reviews for ${game.name}: ${error.message}`
      );
    }

    try {
      const priceAvailable = await updateStoreData(game);
      storeUpdated += 1;

      if (priceAvailable) {
        pricesUpdated += 1;

        console.log(
          `Updated store information and price: ${game.name}.`
        );
      } else {
        pricesUnavailable += 1;

        console.log(
          `Updated store information; no new price: ${game.name}.`
        );
      }
    } catch (error) {
      storeFailed += 1;
      pricesUnavailable += 1;

      console.error(
        `Kept previous store data for ${game.name}: ${error.message}`
      );
    }

    await setTimeout(250);
  }

  // ===== SAVE SUCCESSFUL UPDATES =====

  if (reviewsUpdated > 0 || storeUpdated > 0) {
    await writeFile(
      gamesFile,
      JSON.stringify(games, null, 2) + "\n",
      "utf8"
    );
  }

  console.log(
    `Reviews: ${reviewsUpdated} updated, ${reviewsFailed} failed.`
  );

  console.log(
    `Store information: ${storeUpdated} updated, ${storeFailed} failed.`
  );

  console.log(
    `Prices: ${pricesUpdated} updated, ${pricesUnavailable} unavailable.`
  );

  if (reviewsFailed > 0 || storeFailed > 0) {
    process.exitCode = 1;
  }
}

updateGames().catch((error) => {
  console.error(`Could not update games.json: ${error.message}`);
  process.exitCode = 1;
});