import { readFile, writeFile } from "node:fs/promises";

const gamesFile = new URL("../data/games.json", import.meta.url);

async function updateReviews() {
  const games = JSON.parse(await readFile(gamesFile, "utf8"));

  let updatedCount = 0;
  let failedCount = 0;

  // ===== FETCH REVIEW DATA =====

  for (const game of games) {
    try {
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

      const response = await fetch(url, {
        signal: AbortSignal.timeout(15000)
      });

      if (!response.ok) {
        throw new Error(`Steam returned HTTP ${response.status}.`);
      }

      const data = await response.json();
      const summary = data.response?.query_summary;

      if (
        !Number.isInteger(summary?.total_reviews) ||
        summary.total_reviews < 0 ||
        typeof summary.review_score_desc !== "string" ||
        summary.review_score_desc.trim() === ""
      ) {
        throw new Error("Steam did not return valid review information.");
      }

      // ===== UPDATE SUCCESSFUL RECORDS =====

      game.reviewCount = summary.total_reviews;
      game.reviewLabel = summary.review_score_desc;
      game.reviewsCheckedAt = new Date().toISOString().slice(0, 10);
      game.reviewScope = "All languages, all purchase types";

      updatedCount += 1;

      console.log(`Updated ${game.name}: ${game.reviewCount} reviews.`);
    } catch (error) {
      failedCount += 1;

      console.error(
        `Kept previous data for ${game.name}: ${error.message}`
      );
    }
  }

  // ===== SAVE THE JSON =====

  if (updatedCount > 0) {
    await writeFile(
      gamesFile,
      JSON.stringify(games, null, 2) + "\n",
      "utf8"
    );
  }

  console.log(
    `Finished: ${updatedCount} updated, ${failedCount} failed.`
  );

  if (failedCount > 0) {
    process.exitCode = 1;
  }
}

updateReviews().catch((error) => {
  console.error(`Could not update games.json: ${error.message}`);
  process.exitCode = 1;
});