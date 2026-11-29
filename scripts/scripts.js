/* WRITE YOUR JS HERE... YOU MAY REQUIRE MORE THAN ONE JS FILE. IF SO SAVE IT SEPARATELY IN THE SCRIPTS DIRECTORY */
// ===== MOOD COLORS =====
const moodInputs = document.querySelectorAll('input[name="mood"]');

moodInputs.forEach((input) => {
  input.addEventListener("change", () => {
    document.documentElement.dataset.mood = input.value;
  });
});

// ===== QUIZ NAVIGATION =====

const quizForm = document.querySelector("#game-quiz");

if (quizForm) {
  const questions = [...quizForm.querySelectorAll(".quiz-question")];
  const progressLinks = document.querySelectorAll(".quiz-progress a");

  const homeLink = document.querySelector("#quiz-home");
  const backButton = document.querySelector("#previous-question");
  const nextButton = document.querySelector("#next-question");
  const resultsButton = document.querySelector("#show-results");

  let currentQuestion = 0;

  function showQuestion(index, moveFocus = true) {
    currentQuestion = index;

    questions.forEach((question, questionIndex) => {
      question.hidden = questionIndex !== currentQuestion;
    });

    progressLinks.forEach((link, linkIndex) => {
      if (linkIndex === currentQuestion) {
        link.setAttribute("aria-current", "step");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    const isLastQuestion = currentQuestion === questions.length - 1;

    homeLink.hidden = currentQuestion !== 0;
    backButton.hidden = currentQuestion === 0;
    nextButton.hidden = isLastQuestion;
    resultsButton.hidden = !isLastQuestion;

    // Move focus to the newly displayed question.
    if (moveFocus) {
      const legend = questions[currentQuestion].querySelector("legend");
      legend.tabIndex = -1;
      legend.focus();
    }
  }

  function nextQuestion() {
    const invalidInput =
      questions[currentQuestion].querySelector("input:invalid");

    if (invalidInput) {
      invalidInput.reportValidity();
      return;
    }

    showQuestion(currentQuestion + 1);
  }

  nextButton.addEventListener("click", nextQuestion);

  backButton.addEventListener("click", () => {
    showQuestion(currentQuestion - 1);
  });

  // Reveal the question selected through the progress navigation.
  progressLinks.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showQuestion(index);
    });
  });

  quizForm.addEventListener("submit", (event) => {
    // Treat form submission before the final question as Next.
    if (currentQuestion < questions.length - 1) {
      event.preventDefault();
      nextQuestion();
      return;
    }

    const unansweredQuestion = questions.findIndex((question) => {
      return question.querySelector("input:invalid") !== null;
    });

    if (unansweredQuestion !== -1) {
      event.preventDefault();
      showQuestion(unansweredQuestion);

      questions[unansweredQuestion]
        .querySelector("input:invalid")
        .reportValidity();
    }
  });

  // Reveal unanswered questions before showing validation messages.
  quizForm.noValidate = true;

  showQuestion(0, false);
}

// ===== LOAD GAME CARDS =====

const resultsList = document.querySelector("#game-results");

if (resultsList) {
  const quizParams = new URLSearchParams(window.location.search);

  const quizAnswers = {
    time: quizParams.get("time"),
    company: quizParams.get("company"),
    mood: quizParams.get("mood"),
    effort: quizParams.get("effort")
  };

  console.log("Quiz answers:", quizAnswers);
  const resultsStatus = document.querySelector("#results-status");
  const cardTemplate = document.querySelector("#game-card-template");

  // ===== MATCH EXPLANATIONS =====

  function getMatchExplanation(game) {
    const score = getMatchScore(game);

    if (score === 4) {
      return "Fits your mood and group size, with a session length and effort level that suit your answers.";
    }

    if (score === 3) {
      return "Fits your mood, group size, and available time. Its effort level differs from your preference.";
    }

    if (score === 1) {
      return "Fits your mood, group size, and effort preference. Its suggested session length differs from your available time.";
    }

    return "Fits your mood and group size. Its suggested session length and effort level differ from your preferences.";
  }

  // ===== MATCH SCORING =====

  function getMatchScore(game) {
    let score = 0;

    const timeMatches =
      quizAnswers.time === "any" ||
      game.time.includes(quizAnswers.time);

    const effortMatches =
      quizAnswers.effort === "any" ||
      game.effort.includes(quizAnswers.effort);

    if (timeMatches) {
      score += 3;
    }

    if (effortMatches) {
      score += 1;
    }

    return score;
  }

  async function loadGames() {
    if (
      !quizAnswers.time ||
      !quizAnswers.company ||
      !quizAnswers.mood ||
      !quizAnswers.effort
    ) {
      resultsStatus.textContent =
        "Complete the quiz to get recommendations. Use Back to quiz to begin.";
      return;
    }

    document.documentElement.dataset.mood = quizAnswers.mood;
    resultsStatus.textContent = "Loading game information…";

    try {
      const response = await fetch("data/games.json");

      if (!response.ok) {
        throw new Error(`Game data request failed: ${response.status}`);
      }

      const games = await response.json();

      if (!Array.isArray(games)) {
        throw new Error("Game data must be an array.");
      }

      const matchingGames = games.filter((game) => {
        const moodMatches = game.mood.includes(quizAnswers.mood);

        const companyMatches =
          quizAnswers.company === "any" ||
          game.company.includes(quizAnswers.company);

        const enoughReviews = game.reviewCount >= 5000;

        return moodMatches && companyMatches && enoughReviews;
      });

      matchingGames.sort((firstGame, secondGame) => {
        const scoreDifference =
          getMatchScore(secondGame) - getMatchScore(firstGame);

        if (scoreDifference !== 0) {
          return scoreDifference;
        }

        const nameDifference =
          firstGame.name.localeCompare(secondGame.name);

        if (nameDifference !== 0) {
          return nameDifference;
        }

        return firstGame.id - secondGame.id;
      });

      const displayedGames = matchingGames.slice(0, 3);
      resultsList.replaceChildren();

      displayedGames.forEach((game) => {
        const card = cardTemplate.content.cloneNode(true);


        const image = card.querySelector(".game-image");

        image.addEventListener("error", () => {
          image.hidden = true;
        });

        if (game.headerImage) {
          image.src = game.headerImage;
        } else {
          image.hidden = true;
        }

        card.querySelector(".game-title").textContent = game.name;
        const score = getMatchScore(game);

        card.querySelector(".game-match-score").textContent =
          `Time and effort fit: ${score}/4 points`;
        card.querySelector(".game-match-reason").textContent =
          `Why it fits: ${getMatchExplanation(game)}`;
        card.querySelector(".game-description").textContent =
          game.description;

        card.querySelector(".game-reviews").textContent =
          `${game.reviewLabel} · ${game.reviewCount.toLocaleString()} reviews`;

        const reviewDate = card.querySelector(".game-review-date");
        reviewDate.dateTime = game.reviewsCheckedAt;
        reviewDate.textContent = game.reviewsCheckedAt;

        const detailsLink = card.querySelector(".game-details-link");

        const detailsUrl = new URL(
          "game-details.html",
          window.location.href
        );

        detailsUrl.search = window.location.search;
        detailsUrl.searchParams.set("id", game.id);

        detailsLink.href = detailsUrl.href;

        resultsList.append(card);
      });

      if (displayedGames.length === 0) {
        resultsStatus.textContent =
          "No games in our current collection match your mood and group size preferences with at least 5,000 reviews. Try changing your answers.";
        resultsStatus.textContent = "";
      }
    } catch (error) {
      resultsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load games:", error);
    }
  }

  loadGames();
}

// ===== GAME DETAILS =====

const detailsContainer = document.querySelector("#game-details");

if (detailsContainer) {
  const detailsStatus = document.querySelector("#game-details-status");
  const detailsTemplate = document.querySelector("#game-details-template");
  const backLink = document.querySelector("#back-to-results");

  const detailsParams = new URLSearchParams(window.location.search);
  const gameId = Number(detailsParams.get("id"));

  // Return to the same quiz answers without keeping the game ID.
  detailsParams.delete("id");

  const resultsUrl = new URL("results.html", window.location.href);
  resultsUrl.search = detailsParams.toString();
  backLink.href = resultsUrl.href;

  const mood = detailsParams.get("mood");

  if (mood) {
    document.documentElement.dataset.mood = mood;
  }

  async function loadGameDetails() {
    if (!gameId) {
      detailsStatus.textContent =
        "Choose a game from your results to view its details.";
      return;
    }

    detailsStatus.textContent = "Loading game information…";

    try {
      const response = await fetch("data/games.json");

      if (!response.ok) {
        throw new Error(`Game data request failed: ${response.status}`);
      }

      const games = await response.json();
      const game = games.find((item) => item.id === gameId);

      if (!game) {
        detailsStatus.textContent =
          "This game could not be found. Return to your results to choose another.";
        return;
      }

      const content = detailsTemplate.content.cloneNode(true);

      content.querySelector(".game-title").textContent = game.name;
      content.querySelector(".game-description").textContent =
        game.description;

      content.querySelector(".game-reviews").textContent =
        `${game.reviewLabel} · ${game.reviewCount.toLocaleString()} reviews`;

      const reviewDate = content.querySelector(".game-review-date");
      reviewDate.dateTime = game.reviewsCheckedAt;
      reviewDate.textContent = game.reviewsCheckedAt;

      const image = content.querySelector(".gallery-main-image");

      image.addEventListener("error", () => {
        image.hidden = true;
      });

      if (game.headerImage) {
        image.src = game.headerImage;
        image.alt = `${game.name} cover artwork`;
      } else {
        image.hidden = true;
      }

      const steamLink = content.querySelector(".game-steam-link");
      steamLink.href = game.steamUrl;
      steamLink.textContent = `View ${game.name} on Steam`;

      detailsContainer.replaceChildren(content);
      detailsStatus.textContent = "";
      document.title = `${game.name} | GameMatch`;
    } catch (error) {
      detailsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load game details:", error);
    }
  }

  loadGameDetails();
}