/* WRITE YOUR JS HERE... YOU MAY REQUIRE MORE THAN ONE JS FILE. IF SO SAVE IT SEPARATELY IN THE SCRIPTS DIRECTORY */
// ===== PAGE TRANSITIONS =====

// The browser skips a page transition when the tab is hidden or the
// page reloads partway through. The page still loads normally, so a
// skipped transition is expected and should not show as an error.
function ignoreSkippedTransition(event) {
  event.viewTransition?.ready.catch(() => {});
}

window.addEventListener("pageswap", ignoreSkippedTransition);
window.addEventListener("pagereveal", ignoreSkippedTransition);

// ===== PHONE MENU =====

const siteHeader = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");

if (siteHeader && navToggle) {
  // The CSS only folds the links away once this class is on, so the
  // links stay visible if this script never runs.
  siteHeader.classList.add("has-menu");

  function setMenuOpen(isOpen) {
    navToggle.setAttribute("aria-expanded", String(isOpen));
  }

  navToggle.addEventListener("click", () => {
    setMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
  });

  // Escape closes the menu and returns focus to the button.
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      navToggle.getAttribute("aria-expanded") === "true"
    ) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  // A tap anywhere outside the header closes it.
  document.addEventListener("click", (event) => {
    if (!siteHeader.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  // Coming back with the browser's Back button shows the page closed.
  window.addEventListener("pageshow", () => setMenuOpen(false));
}

// ===== ART BACKDROPS =====

// Every page shows blurred game art behind its top (styles.css), and
// the art narrows as you go: one game per vibe on Home, How it works
// and About; the chosen vibe's games in the quiz; your top pick on
// results; and the game itself on its details page. Screenshots, not
// cover art, so the wash shows each game's world instead of its logo.
const steamArt =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps";

const vibeArt = {
  relaxing: [
    `${steamArt}/413150/ss_b887651a93b0525739049eb4194f633de2df75be.600x338.jpg?t=1786554168`, // Stardew Valley
    `${steamArt}/433340/ss_5339a74c4563d40a1d8a5638db2a9ed59c5b883b.600x338.jpg?t=1758651509`, // Slime Rancher
    `${steamArt}/1055540/ss_f2123fea859e299736a3e99d130238c784d53e75.600x338.jpg?t=1777758958` // A Short Hike
  ],
  energetic: [
    `${steamArt}/1145360/ss_c0fed447426b69981cf1721756acf75369801b31.600x338.jpg?t=1758127023`, // Hades
    `${steamArt}/632360/ss_2bb49071317f7b241a527cf6e7aabd2cb6af055b.600x338.jpg?t=1791475448`, // Risk of Rain 2
    `${steamArt}/548430/5ffa803484da48da16db9006d7f4313db8999c2a/ss_5ffa803484da48da16db9006d7f4313db8999c2a.600x338.jpg?t=1794917410` // Deep Rock Galactic
  ],
  immersive: [
    `${steamArt}/1086940/ss_cf936d31061b58e98e0c646aee00e6030c410cda.600x338.jpg?t=1777363040`, // Baldur's Gate 3
    `${steamArt}/383870/ss_80432f2d4f4192017115c23e7dff090df95b204a.600x338.jpg?t=1755789801`, // Firewatch
    `${steamArt}/892970/ss_a600a7d4ca954543e22f571a9629521a13f82143.600x338.jpg?t=1791544831` // Valheim
  ],
  competitive: [
    `${steamArt}/730/ss_13bb35638c0267759276f511ee97064773b37a51.600x338.jpg?t=1793054556`, // Counter-Strike 2
    `${steamArt}/570/ss_ad8eee787704745ccdecdfde3a5cd2733704898d.600x338.jpg?t=1791407503`, // Dota 2
    `${steamArt}/291550/9edbf5f29fec4c254cb6edd29e90d532fe5af415/ss_9edbf5f29fec4c254cb6edd29e90d532fe5af415.600x338.jpg?t=1795011072` // Brawlhalla
  ]
};

// One game from each vibe, in quiz order.
const collectionArt = Object.values(vibeArt).map(([firstGame]) => firstGame);

const pageBackdrop = document.querySelector(".page-backdrop");
const isQuizPage = document.querySelector(".quiz-page") !== null;

// variant "vibes" tints the four columns in the four vibe colors.
function paintBackdrop(sources, variant) {
  if (!pageBackdrop || sources.length === 0) {
    return;
  }

  const artKey = [variant, ...sources].join(" ");

  if (pageBackdrop.dataset.art === artKey) {
    return;
  }

  pageBackdrop.dataset.art = artKey;

  const layer = document.createElement("div");
  layer.className = "backdrop-art";

  if (variant) {
    layer.classList.add(`backdrop-art--${variant}`);
  }

  const images = sources.map((source) => {
    const image = document.createElement("img");
    image.alt = "";
    image.src = source;
    layer.append(image);
    return image;
  });

  // Wait until every picture is ready, so a set never fades in half
  // drawn. One that fails leaves its column empty, so the rest (and
  // their vibe colors) stay in place.
  Promise.allSettled(images.map((image) => image.decode())).then(
    (results) => {
      // A newer set was asked for while these loaded.
      if (pageBackdrop.dataset.art !== artKey) {
        return;
      }

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          images[index].style.visibility = "hidden";
        }
      });

      if (results.every((result) => result.status === "rejected")) {
        return;
      }

      let stack = pageBackdrop.querySelector(".backdrop-stack");

      // First art on the page: the whole stack fades in.
      if (!stack) {
        stack = document.createElement("div");
        stack.className = "backdrop-stack";
        layer.classList.add("is-shown");
        stack.append(layer);
        pageBackdrop.append(stack);
        void stack.offsetWidth;
        stack.classList.add("is-shown");
        return;
      }

      // A new set fades in over the old one, which then goes.
      const oldLayers = stack.querySelectorAll(".backdrop-art");
      stack.append(layer);
      void layer.offsetWidth;
      layer.classList.add("is-shown");

      setTimeout(() => {
        oldLayers.forEach((oldLayer) => oldLayer.remove());
      }, 400);
    }
  );
}

// A game's first screenshot (small size), or its cover if it has none.
function getBackdropArt(game) {
  return game?.screenshots?.[0]?.thumbnail ?? game?.headerImage;
}

if (document.querySelector(".home-page, .content-page")) {
  paintBackdrop(collectionArt, "vibes");
}

// ===== MOOD COLORS =====

// The vibe from the last finished quiz is remembered in sessionStorage
// for the rest of the visit (a new visit starts amber again, since the
// quiz is about the mood you are in right now),
// so pages without answers in their URL (Home, How it works, About)
// keep that color. Pages with answers in the URL use those instead.
const moodStorageKey = "gamematch-mood";
const knownMoods = ["relaxing", "energetic", "immersive", "competitive"];

// Earlier versions kept the vibe in localStorage; clear any copy left
// behind so it does not sit in the browser for good.
try {
  localStorage.removeItem(moodStorageKey);
} catch {
  // Storage can be blocked; there is nothing to clear then.
}

function getSavedMood() {
  try {
    const mood = sessionStorage.getItem(moodStorageKey);
    return knownMoods.includes(mood) ? mood : null;
  } catch {
    // Storage can be blocked (for example in some private modes).
    return null;
  }
}

function saveMood(mood) {
  try {
    if (knownMoods.includes(mood)) {
      sessionStorage.setItem(moodStorageKey, mood);
    } else {
      sessionStorage.removeItem(moodStorageKey);
    }
  } catch {
    // Without storage the color simply resets on the next page.
  }
}

// The tab icon's dot follows the vibe too. It is redrawn from the page's
// --accent color, so the colors live only in styles.css. Without
// JavaScript the amber images/favicon.svg stays in place.
const tabIcon = document.querySelector('link[rel="icon"]');

function updateTabIcon() {
  if (!tabIcon) {
    return;
  }

  const accent = getComputedStyle(document.documentElement)
    .getPropertyValue("--accent")
    .trim();

  const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">' +
    '<rect width="32" height="32" rx="7" fill="#0f1a33"/>' +
    `<circle cx="16" cy="16" r="8" fill="${accent}"/></svg>`;

  tabIcon.href = `data:image/svg+xml,${encodeURIComponent(icon)}`;
}

function showMood(mood) {
  if (knownMoods.includes(mood)) {
    document.documentElement.dataset.mood = mood;
  } else {
    delete document.documentElement.dataset.mood;
  }

  updateTabIcon();
}

const moodInputs = document.querySelectorAll('input[name="mood"]');
const urlMood = new URLSearchParams(window.location.search).get("mood");
const isSurprisePage =
  new URLSearchParams(window.location.search).get("surprise") === "1";

function updateMoodColor() {
  const selectedMood = document.querySelector(
    'input[name="mood"]:checked'
  );

  // A vibe picked on the quiz, then one in the URL, then the saved one.
  // Surprise picks are random, not a vibe, so they stay amber.
  const savedMood = isSurprisePage ? null : getSavedMood();

  showMood(selectedMood?.value ?? urlMood ?? savedMood);

  // In the quiz, the art behind the page turns into games of the
  // vibe being picked.
  if (isQuizPage) {
    const pickedVibe = selectedMood?.value;

    if (vibeArt[pickedVibe]) {
      paintBackdrop(vibeArt[pickedVibe]);
    } else {
      paintBackdrop(collectionArt, "vibes");
    }
  }
}

moodInputs.forEach((input) => {
  input.addEventListener("change", updateMoodColor);
});

// In the quiz, start fetching a vibe's art as soon as someone points
// at or tabs to it, so the art is usually ready by the time they pick.
if (isQuizPage) {
  const warmedVibes = new Set();

  moodInputs.forEach((input) => {
    const warmVibeArt = () => {
      if (warmedVibes.has(input.value)) {
        return;
      }

      warmedVibes.add(input.value);
      (vibeArt[input.value] ?? []).forEach((source) => {
        new Image().src = source;
      });
    };

    input.closest("label")?.addEventListener("pointerenter", warmVibeArt);
    input.addEventListener("focus", warmVibeArt);
  });
}

window.addEventListener("pageshow", () => {
  // Allow the browser to finish restoring form selections, and pick up
  // a vibe saved on another page when this one comes back from history.
  setTimeout(updateMoodColor, 0);
});

updateMoodColor();

// ===== HOW IT WORKS: THE JOURNEY LIGHTS UP ON SCROLL =====

// The page reads as one journey: the four quiz stages, then Results,
// Details and Steam. As the reader scrolls, each step lights in order
// in the vibe's color, so reaching the end of the page means the whole
// path from question to game has been walked.
const journeySteps = [
  ...document.querySelectorAll(".stage-guide li, .next-steps li")
];

if (journeySteps.length > 0) {
  let stageFrame = null;

  // Step 1 is always lit, and the rest light evenly across the page's
  // scroll, the last one just before the end. Tying it to scroll
  // progress, not to where each step sits, means only step 1 is lit
  // when the page opens on phones and desktops alike. A step also has
  // to be on screen, so none lights while it is still out of view.
  // Checking on every scroll (once per frame) catches big jumps too,
  // such as the Home and End keys.
  function lightReachedStages() {
    stageFrame = null;
    const scrollRange =
      document.documentElement.scrollHeight - window.innerHeight;

    // A page too short to scroll shows the whole journey lit.
    const progress = scrollRange < 40 ? 1 : window.scrollY / scrollRange;
    const stepShare = 0.95 / (journeySteps.length - 1);

    journeySteps.forEach((step, index) => {
      const isOnScreen =
        step.getBoundingClientRect().top < window.innerHeight;

      step.classList.toggle(
        "is-reached",
        index === 0 || (isOnScreen && progress >= index * stepShare)
      );
    });
  }

  function queueStageCheck() {
    stageFrame ??= requestAnimationFrame(lightReachedStages);
  }

  window.addEventListener("scroll", queueStageCheck, { passive: true });
  window.addEventListener("resize", queueStageCheck);
  lightReachedStages();
}

// ===== QUIZ NAVIGATION =====

const quizForm = document.querySelector("#game-quiz");

if (quizForm) {
  const questions = [...quizForm.querySelectorAll(".quiz-question")];
  const progressLinks = document.querySelectorAll(".quiz-progress a");
  const progressStatus = document.querySelector("#quiz-progress-status");

  // ===== ANSWERED QUESTION STATES =====

  function updateQuizProgress() {
    let answeredCount = 0;

    progressLinks.forEach((link, index) => {
      const isAnswered =
        questions[index].querySelector("input:checked") !== null;

      link.classList.toggle("is-complete", isAnswered);

      if (isAnswered) {
        answeredCount += 1;
      }

      const label = link.textContent.trim();
      const answerState = isAnswered ? "answered" : "not answered";

      link.setAttribute("aria-label", `${label}, ${answerState}`);
    });

    const message =
      `${answeredCount} of ${questions.length} stages cleared.`;

    if (progressStatus.textContent !== message) {
      progressStatus.textContent = message;
    }
  }

  const homeLink = document.querySelector("#quiz-home");
  const backButton = document.querySelector("#previous-question");
  const nextButton = document.querySelector("#next-question");
  const resultsButton = document.querySelector("#show-results");

  let currentQuestion = 0;

  const motionPreference = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function stopQuestionAnimation() {
    questions.forEach((question) => {
      question.classList.remove("is-entering");
    });
  }

  motionPreference.addEventListener("change", stopQuestionAnimation);
  quizForm.addEventListener("keydown", stopQuestionAnimation);
  quizForm.addEventListener("change", stopQuestionAnimation);
  window.addEventListener("pagehide", stopQuestionAnimation);

  quizForm.addEventListener("animationend", (event) => {
    if (event.animationName === "quiz-options-enter") {
      event.target.closest(".quiz-question").classList.remove("is-entering");
    }

    if (event.animationName === "quiz-option-lock-in") {
      event.target.classList.remove("is-locking-in");
    }
  });

  // ===== LOCK-IN FEEDBACK =====
  // Bump the card only when someone picks it, not when answers are
  // restored from the URL or a question is shown again.

  quizForm.addEventListener("change", (event) => {
    const option = event.target.closest(".quiz-option");

    if (!option || motionPreference.matches) {
      return;
    }

    option.classList.remove("is-locking-in");
    // Read layout so the animation restarts on a repeat pick.
    void option.offsetWidth;
    option.classList.add("is-locking-in");
  });

  // ===== RESTORE ANSWERS FROM THE URL =====

  const savedAnswers = new URLSearchParams(window.location.search);

  if (savedAnswers.get("fresh") === "1") {
    // Starting over forgets the remembered vibe, back to amber.
    saveMood(null);
    quizForm.reset();

    window.addEventListener("pageshow", () => {
      setTimeout(() => {
        quizForm.reset();
        showQuestion(0, false);
        updateMoodColor();
        updateQuizProgress();

        const cleanUrl = new URL("quiz.html", window.location.href);
        window.history.replaceState(null, "", cleanUrl.href);
      }, 0);
    }, { once: true });
  } else {
    quizForm.querySelectorAll('input[type="radio"]').forEach((input) => {
      const savedValue = savedAnswers.get(input.name);

      if (savedValue === input.value) {
        input.checked = true;
      }
    });
  }

  updateMoodColor();
  function showQuestion(index, moveFocus = true, animate = false) {
    const questionChanged = index !== currentQuestion;

    stopQuestionAnimation();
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

    if (moveFocus) {
      const legend = questions[currentQuestion].querySelector("legend");
      legend.tabIndex = -1;
      legend.focus();
    }

    if (animate && questionChanged && !motionPreference.matches) {
      questions[currentQuestion].classList.add("is-entering");
    }
  }

  function nextQuestion(event) {
    const invalidInput =
      questions[currentQuestion].querySelector("input:invalid");

    if (invalidInput) {
      stopQuestionAnimation();
      invalidInput.reportValidity();
      return;
    }

    showQuestion(currentQuestion + 1, true, event?.detail > 0);
  }

  nextButton.addEventListener("click", nextQuestion);

  backButton.addEventListener("click", (event) => {
    showQuestion(currentQuestion - 1, true, event.detail > 0);
  });

  progressLinks.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showQuestion(index, true, event.detail > 0);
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

  quizForm.addEventListener("change", updateQuizProgress);

  window.addEventListener("pageshow", () => {
    setTimeout(updateQuizProgress, 0);
  });

  showQuestion(0, false);
  updateQuizProgress();
}

// ===== MATCHING (SHARED BY RESULTS AND DETAILS) =====
// The results page ranks and explains every pick, and the details page
// repeats the same fit, so the reason travels with the game.

// ===== TIME FIT =====
// Time is a ceiling, not a label: a game fits when its shortest
// good session fits in the time you have. More time never hides a
// game; games built for exactly your session length rank first.

const sessionLengths = ["quick", "hour", "long"];

function getTimeMatches(game, answers) {
  if (answers.time === "any") {
    return true;
  }

  const shortestSession = Math.min(
    ...game.time.map((length) => sessionLengths.indexOf(length))
  );

  return shortestSession <= sessionLengths.indexOf(answers.time);
}

function isIdealSessionLength(game, answers) {
  return answers.time === "any" || game.time.includes(answers.time);
}

function getEffortMatches(game, answers) {
  return (
    answers.effort === "any" ||
    game.effort.includes(answers.effort)
  );
}

// ===== REVIEW STRENGTH (TIE-BREAKS) =====

const reviewRanks = {
  "Overwhelmingly Positive": 4,
  "Very Positive": 3,
  "Mostly Positive": 2,
  Positive: 1
};

function getReviewRank(game) {
  return reviewRanks[game.reviewLabel] ?? 0;
}

// ===== MATCH EXPLANATIONS =====
// Each reason starts from your answers ("fits in 30 minutes", "plays
// solo"), then says what sets the game apart: its genre and anything it
// offers beyond your answers ("A farming sim with co-op too."), so two
// 4/4 games still read differently. Where an answer was "any", the
// game's own range stands in. A 3/4 game says exactly what doesn't fit.

// The game's own range, for answers left open.
const sessionPhrases = {
  quick: "sessions under 30 minutes",
  hour: "about an hour a session",
  long: "long sessions",
  "quick hour": "sessions up to an hour",
  "hour long": "sessions of an hour or more",
  "quick hour long": "any session length"
};

const partyPhrases = {
  solo: "single-player",
  duo: "made for two",
  group: "made for a squad",
  "solo duo": "solo or with a friend",
  "duo group": "co-op for two or more",
  "solo duo group": "solo or with friends"
};

const effortPhrases = {
  low: "easy to pick up",
  medium: "normal difficulty",
  high: "demanding",
  "low medium": "easy to normal difficulty",
  "medium high": "normal to hard difficulty",
  "low medium high": "any difficulty"
};

// Your answers, when the game is built for them.
const timeFitPhrases = {
  quick: "fits in 30 minutes",
  hour: "fits in 90 minutes",
  long: "made for long sessions"
};

const companyFitPhrases = {
  solo: "plays solo",
  duo: "plays with a friend",
  group: "plays with your group"
};

const effortFitPhrases = {
  low: "easy to pick up",
  medium: "normal difficulty",
  high: "a real challenge"
};

const companyOrder = ["solo", "duo", "group"];
const effortLevels = ["low", "medium", "high"];
const effortNames = { low: "Easy", medium: "Normal", high: "Hard" };
const timeLimits = { quick: "30 minutes", hour: "90 minutes" };

// Tags in a fixed order, so ["hour", "quick"] reads like ["quick", "hour"].
function getTagKey(tags, order) {
  return order.filter((tag) => tags.includes(tag)).join(" ");
}

// What the game offers beyond your answers, such as co-op for a solo
// player, or nothing when it is built for exactly that.
function getExtraRange(game, answers) {
  const { company, time } = answers;
  const extras = [];

  if (company === "solo" && game.company.length > 1) {
    extras.push("co-op");
  } else if (company !== "any" && company !== "solo") {
    if (game.company.includes("solo")) {
      extras.push("solo play");
    } else if (company === "duo" && game.company.includes("group")) {
      extras.push("room for bigger groups");
    }
  }

  if (time !== "any" && time !== "long") {
    const longest = Math.max(
      ...game.time.map((length) => sessionLengths.indexOf(length))
    );

    if (longest > sessionLengths.indexOf(time)) {
      extras.push("longer sessions");
    }
  }

  return extras;
}

// The game's main genre as a noun: "a farming sim", "an FPS",
// "a puzzle game".
const genreNouns = [
  "sim", "builder", "shooter", "rpg", "fps", "moba", "adventure",
  "royale", "battler", "heaven", "up", "platformer", "game"
];
const genreAcronyms = ["FPS", "MOBA", "RPG"];

function getGenreNoun(game) {
  const genre = game.genres?.[0];

  if (!genre) {
    return "";
  }

  const words = genre
    .split(" ")
    .map((word) => (genreAcronyms.includes(word) ? word : word.toLowerCase()));
  const lastWord = words.at(-1).split("-").at(-1).toLowerCase();

  if (!genreNouns.includes(lastWord)) {
    words.push("game");
  }

  const phrase = words.join(" ");
  const article = /^([aeiou]|FPS|RPG)/i.test(phrase) ? "an" : "a";

  return `${article} ${phrase}`;
}

function getMatchExplanation(game, answers) {
  const fits = [];
  const misses = [];

  if (answers.time === "any" || !isIdealSessionLength(game, answers)) {
    // Shorter sessions than you have still fit; say how short.
    if (getTimeMatches(game, answers)) {
      fits.push(sessionPhrases[getTagKey(game.time, sessionLengths)]);
    } else {
      misses.push(`sessions run past ${timeLimits[answers.time]}`);
    }
  } else {
    fits.push(timeFitPhrases[answers.time]);
  }

  fits.push(
    answers.company === "any"
      ? partyPhrases[getTagKey(game.company, companyOrder)]
      : companyFitPhrases[answers.company]
  );

  if (answers.effort === "any") {
    fits.push(effortPhrases[getTagKey(game.effort, effortLevels)]);
  } else if (getEffortMatches(game, answers)) {
    fits.push(effortFitPhrases[answers.effort]);
  } else {
    const easiest = Math.min(
      ...game.effort.map((level) => effortLevels.indexOf(level))
    );
    const comparison =
      easiest > effortLevels.indexOf(answers.effort) ? "harder" : "easier";

    misses.push(`it's ${comparison} than ${effortNames[answers.effort]}`);
  }

  // Leave out any phrase the data has no wording for.
  const sentence = fits.filter(Boolean).join(", ");

  const fit = misses.length
    ? `${sentence}, but ${misses.join(" and ")}`
    : sentence;
  const reason = `${fit.charAt(0).toUpperCase()}${fit.slice(1)}.`;

  // Then what sets this game apart: its genre, and (for a full match)
  // anything it offers beyond your answers.
  const genre = getGenreNoun(game);
  const extras = misses.length ? [] : getExtraRange(game, answers);

  if (!genre) {
    return reason;
  }

  const detail = extras.length
    ? `${genre} with ${extras.join(" and ")} too`
    : genre;

  return `${reason} ${detail.charAt(0).toUpperCase()}${detail.slice(1)}.`;
}

// ===== MATCH SCORING =====

function getMatchScore(game, answers) {
  let score = 0;

  const moodMatches =
    game.mood.includes(answers.mood);

  const companyMatches =
    answers.company === "any" ||
    game.company.includes(answers.company);

  const timeMatches = getTimeMatches(game, answers);
  const effortMatches = getEffortMatches(game, answers);

  if (moodMatches) {
    score += 1;
  }

  if (companyMatches) {
    score += 1;
  }

  if (timeMatches) {
    score += 1;
  }

  if (effortMatches) {
    score += 1;
  }

  return score;
}

// ===== LOAD GAME CARDS =====

const resultsList = document.querySelector("#game-results");

if (resultsList) {
  const quizParams = new URLSearchParams(window.location.search);
  const backToQuiz = document.querySelector("#back-to-quiz");

  // "Surprise me" on the homepage skips the quiz: the page then shows
  // three random games, says plainly that nothing was matched, and
  // points back to the quiz for picks that fit.
  const isSurprise = quizParams.get("surprise") === "1";

  if (backToQuiz && isSurprise) {
    backToQuiz.href = "quiz.html?fresh=1";
    backToQuiz.textContent = "Take the quiz for picks that fit";
  } else if (backToQuiz) {
    const quizUrl = new URL("quiz.html", window.location.href);

    quizUrl.search = quizParams.toString();
    ["show", "close", "exact", "set"].forEach((name) => {
      quizUrl.searchParams.delete(name);
    });

    backToQuiz.href = quizUrl.href;
  }

  const quizAnswers = {
    time: quizParams.get("time"),
    company: quizParams.get("company"),
    mood: quizParams.get("mood"),
    effort: quizParams.get("effort")
  };

  const resultsStatus = document.querySelector("#results-status");
  const cardTemplate = document.querySelector("#game-card-template");

  // Games that fit all four answers come first. Close matches (one
  // answer off) wait in their own section until asked for, so the
  // first screen stays short but a game worth a trade-off is one
  // click away.
  const moreMatchesButton = document.querySelector("#more-matches");
  const closeSection = document.querySelector("#close-matches");
  const closeList = document.querySelector("#close-results");
  const showCloseButton = document.querySelector("#show-close-matches");
  const moreCloseButton = document.querySelector("#more-close-matches");

  const gamesPerBatch = 3;

  function readCount(name) {
    const count = Number(quizParams.get(name));

    return Number.isInteger(count) && count > 0 ? count : 0;
  }

  // How many of each list are showing. They live in the URL, so the
  // way back from a game's details shows the same cards.
  let shownMatches = Math.max(gamesPerBatch, readCount("show"));
  let shownClose = readCount("close");

  let exactGames = [];
  let closeGames = [];
  let cachedGames = null;

  // Display existing answer state; this does not change matching or scoring.
  const answerSummary = document.querySelector("#answer-summary");
  const answerLabels = {
    mood: {
      relaxing: "Relaxing",
      energetic: "Energetic",
      immersive: "Immersive",
      competitive: "Competitive"
    },
    time: {
      quick: "Up to 30 minutes",
      hour: "31–90 minutes",
      long: "More than 90 minutes",
      any: "No time limit"
    },
    company: {
      solo: "Solo",
      duo: "Duo",
      group: "Squad of 3+",
      any: "Any party size"
    },
    effort: {
      low: "Easy",
      medium: "Normal",
      high: "Hard",
      any: "Any difficulty"
    }
  };
  const answerNames = {
    time: "Session", company: "Party", mood: "Vibe", effort: "Difficulty"
  };

  if (
    answerSummary &&
    Object.keys(answerLabels).every((key) => answerLabels[key][quizAnswers[key]])
  ) {
    Object.keys(answerLabels).forEach((key) => {
      const group = document.createElement("div");
      const label = document.createElement("dt");
      const value = document.createElement("dd");
      label.textContent = answerNames[key];
      value.textContent = answerLabels[key][quizAnswers[key]];
      group.append(label, value);
      answerSummary.append(group);
    });
    answerSummary.hidden = false;
  }

  // ===== RESULTS URL AND FOCUS =====

  function updateResultsUrl() {
    const resultsUrl = new URL(window.location.href);

    // Older links may still carry the filter and set from before.
    resultsUrl.searchParams.delete("exact");
    resultsUrl.searchParams.delete("set");

    if (shownMatches > gamesPerBatch) {
      resultsUrl.searchParams.set("show", shownMatches);
    } else {
      resultsUrl.searchParams.delete("show");
    }

    if (shownClose > 0) {
      resultsUrl.searchParams.set("close", shownClose);
    } else {
      resultsUrl.searchParams.delete("close");
    }

    window.history.replaceState(null, "", resultsUrl.href);

    // Every details link carries this address back with it.
    document.querySelectorAll(".game-details-link").forEach((link) => {
      const detailsUrl = new URL(link.href);

      detailsUrl.search = resultsUrl.search;
      detailsUrl.searchParams.set("id", link.dataset.gameId);
      link.href = detailsUrl.href;
    });
  }

  // Focus the first card just added, without the browser's own scroll
  // (which would hide the card art above the title); then bring the
  // whole card into view if it isn't already.
  function focusCard(item) {
    const title = item?.querySelector(".game-title");

    if (title) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
      item.scrollIntoView({ block: "nearest" });
    }
  }

  // ===== GAME DATA AND CARDS =====

  async function getGames() {
    if (cachedGames === null) {
      const response = await fetch("data/games.json");

      if (!response.ok) {
        throw new Error(`Game data request failed: ${response.status}`);
      }

      const games = await response.json();

      if (!Array.isArray(games)) {
        throw new Error("Game data must be an array.");
      }

      cachedGames = games;
    }

    return cachedGames;
  }

  // isLead marks the first card of all: the best fit. Close matches sit
  // under their own section heading, so their titles step down a level.
  function buildCard(game, index, isLead = false, headingLevel = 2) {
    const card = cardTemplate.content.cloneNode(true);
    const image = card.querySelector(".game-image");

    if (headingLevel === 3) {
      const title = document.createElement("h3");

      title.className = "game-title";
      card.querySelector(".game-title").replaceWith(title);
    }

    // Each card's place in the hand sets when it deals in (styles.css).
    card.querySelector("li").style.setProperty("--deal-index", index);

    image.addEventListener("error", () => {
      image.hidden = true;
    });

    // Cards arrive three at a time, so none load lazily; the top
    // pick's image is the largest thing on screen, so it goes first.
    if (isLead || (isSurprise && index === 0)) {
      image.fetchPriority = "high";
    }

    if (game.headerImage) {
      image.src = game.headerImage;
    } else {
      image.hidden = true;
    }

    card.querySelector(".game-title").textContent = game.name;

    // A badge on the cover art. It follows the title in reading order,
    // so screen readers hear the game's name first.
    if (isLead) {
      const badge = document.createElement("span");
      badge.className = "game-top-pick";
      badge.textContent = "Top pick";
      card.querySelector("li").classList.add("is-lead");
      card.querySelector(".game-title").after(badge);
    }
    card.querySelector(".game-summary").textContent = game.summary;

    // Random picks were never matched, so they carry no score.
    if (isSurprise) {
      card.querySelector(".game-match").remove();
    } else {
      card.querySelector(".game-match-score").textContent =
        `${getMatchScore(game, quizAnswers)}/4`;
      card.querySelector(".game-match-reason").textContent =
        getMatchExplanation(game, quizAnswers);
    }

    card.querySelector(".game-reviews").textContent =
      `${game.reviewLabel} · ${game.reviewCount.toLocaleString()} reviews`;

    const detailsLink = card.querySelector(".game-details-link");
    const detailsUrl = new URL("game-details.html", window.location.href);

    detailsUrl.search = window.location.search;
    detailsUrl.searchParams.set("id", game.id);

    detailsLink.href = detailsUrl.href;
    detailsLink.dataset.gameId = game.id;
    detailsLink.setAttribute("aria-label", `View game details: ${game.name}`);

    return card;
  }

  // ===== LOAD AND DISPLAY MATCHES =====

  function compareMatches(firstGame, secondGame) {
    const scoreDifference =
      getMatchScore(secondGame, quizAnswers) -
      getMatchScore(firstGame, quizAnswers);

    if (scoreDifference !== 0) {
      return scoreDifference;
    }

    // Prefer games built for the session length you picked.
    const sessionDifference =
      Number(isIdealSessionLength(secondGame, quizAnswers)) -
      Number(isIdealSessionLength(firstGame, quizAnswers));

    if (sessionDifference !== 0) {
      return sessionDifference;
    }

    // Then the best-reviewed games: review rating first, then how
    // many players reviewed it, so the top pick is a sure thing.
    const ratingDifference =
      getReviewRank(secondGame) - getReviewRank(firstGame);

    if (ratingDifference !== 0) {
      return ratingDifference;
    }

    const reviewDifference = secondGame.reviewCount - firstGame.reviewCount;

    if (reviewDifference !== 0) {
      return reviewDifference;
    }

    const nameDifference = firstGame.name.localeCompare(secondGame.name);

    if (nameDifference !== 0) {
      return nameDifference;
    }

    return firstGame.id - secondGame.id;
  }

  function countGames(count) {
    return `${count} ${count === 1 ? "game" : "games"}`;
  }

  // Add the cards from `start` up to the number showing. Each batch of
  // three deals in left to right, like the first.
  function addCards(list, games, start, end, headingLevel) {
    games.slice(start, end).forEach((game, offset) => {
      const index = start + offset;

      list.append(
        buildCard(
          game,
          index % gamesPerBatch,
          list === resultsList && index === 0,
          headingLevel
        )
      );
    });
  }

  function showMatches(start) {
    addCards(resultsList, exactGames, start, shownMatches, 2);

    const remaining = exactGames.length - shownMatches;

    moreMatchesButton.closest(".results-more").hidden = remaining <= 0;
    moreMatchesButton.textContent = `Show more matches (${remaining} left)`;

    if (exactGames.length === 0) {
      resultsStatus.textContent = closeGames.length
        ? "No game fits all four answers, but these come close."
        : "No suitable games found in our current collection. Try changing your answers.";
    } else if (remaining <= 0) {
      // Too few for a full row: say why close matches are already open.
      const closeNote =
        exactGames.length < gamesPerBatch && closeGames.length
          ? " Close matches are below."
          : "";

      resultsStatus.textContent =
        `${countGames(exactGames.length)} ${exactGames.length === 1 ? "fits" : "fit"} all four answers.${closeNote}`;
    } else {
      resultsStatus.textContent =
        `Showing ${shownMatches} of ${exactGames.length} games that fit all four answers.`;
    }
  }

  function showCloseMatches(start) {
    const isOpen = shownClose > 0;
    const remaining = closeGames.length - shownClose;

    closeSection.hidden = closeGames.length === 0;
    closeList.hidden = !isOpen;
    showCloseButton.hidden = isOpen;
    showCloseButton.setAttribute("aria-expanded", String(isOpen));
    showCloseButton.textContent =
      `Show ${closeGames.length} close ${closeGames.length === 1 ? "match" : "matches"}`;

    addCards(closeList, closeGames, start, shownClose, 3);

    moreCloseButton.closest(".results-more").hidden =
      !isOpen || remaining <= 0;
    moreCloseButton.textContent =
      `Show more close matches (${remaining} left)`;
  }

  async function loadGames() {
    if (
      !quizAnswers.time ||
      !quizAnswers.company ||
      !quizAnswers.mood ||
      !quizAnswers.effort
    ) {
      // An unfinished quiz: say how far it got, and offer one clear way
      // forward. The button keeps any answers already given, so the
      // quiz picks up where it stopped. The filter and the edit links
      // have nothing to act on yet, so they step aside.
      const answeredCount = [
        quizAnswers.time,
        quizAnswers.company,
        quizAnswers.mood,
        quizAnswers.effort
      ].filter(Boolean).length;
      const finishQuiz = document.querySelector("#finish-quiz");

      resultsStatus.textContent =
        answeredCount === 0
          ? "Answer the four quiz questions to see your picks."
          : `Your quiz has ${answeredCount} of 4 answers. Finish it to see your picks.`;

      finishQuiz.href = backToQuiz.href;
      finishQuiz.textContent =
        answeredCount === 0 ? "Take the quiz" : "Finish the quiz";

      document.querySelector("#results-empty").hidden = false;
      document.querySelector(".results-filters").hidden = true;
      document.querySelector(".results-actions").hidden = true;

      resultsList.removeAttribute("aria-busy");
      return;
    }

    // A finished quiz: remember its vibe for the other pages.
    saveMood(quizAnswers.mood);
    showMood(quizAnswers.mood);
    resultsStatus.textContent = "Loading game information…";

    try {
      await getGames();

      // Your vibe and party size must fit. A game that misses on
      // session length or difficulty (one, not both) is a close match.
      const candidates = cachedGames
        .filter((game) => {
          const moodMatches = game.mood.includes(quizAnswers.mood);

          const companyMatches =
            quizAnswers.company === "any" ||
            game.company.includes(quizAnswers.company);

          const enoughReviews = game.reviewCount >= 5000;

          return moodMatches && companyMatches && enoughReviews;
        })
        .sort(compareMatches);

      exactGames = candidates.filter((game) => {
        return getMatchScore(game, quizAnswers) === 4;
      });
      closeGames = candidates.filter((game) => {
        return getMatchScore(game, quizAnswers) === 3;
      });

      shownMatches = Math.min(shownMatches, exactGames.length);

      // Too few games fit all four: the close matches open from the
      // start, so the page never offers just one or two games.
      if (exactGames.length < gamesPerBatch) {
        shownClose = Math.max(shownClose, gamesPerBatch);
      }

      shownClose = Math.min(shownClose, closeGames.length);

      resultsList.replaceChildren();
      closeList.replaceChildren();
      showMatches(0);
      showCloseMatches(0);
      updateResultsUrl();

      // The top pick sets the art behind the page.
      const topPickArt = getBackdropArt(exactGames[0] ?? closeGames[0]);

      if (topPickArt) {
        paintBackdrop([topPickArt]);
      }
    } catch (error) {
      resultsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load games:", error);
    } finally {
      resultsList.removeAttribute("aria-busy");
    }
  }

  // ===== SURPRISE PICKS =====

  const shuffleButton = document.querySelector("#shuffle-picks");
  const picksPerSurprise = 3;

  // Fisher–Yates: every game in the pool is equally likely.
  function pickRandomGames(pool, count) {
    const shuffled = [...pool];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] =
        [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled.slice(0, count);
  }

  // The picks live in the URL, so coming back from a game's details
  // shows the same three instead of a fresh draw.
  async function showSurprise(reshuffle = false) {
    resultsStatus.textContent = "Picking three games…";

    try {
      const pool = (await getGames()).filter((game) => {
        return game.reviewCount >= 5000;
      });

      const savedIds = (quizParams.get("picks") || "")
        .split(",")
        .map(Number);
      const savedPicks = savedIds
        .map((id) => pool.find((game) => game.id === id))
        .filter(Boolean);

      let picks = savedPicks;

      if (reshuffle || picks.length !== picksPerSurprise) {
        // A new draw avoids the games already on screen when it can.
        const fresh = pool.filter((game) => !savedIds.includes(game.id));
        picks = pickRandomGames(
          fresh.length >= picksPerSurprise ? fresh : pool,
          picksPerSurprise
        );
      }

      quizParams.set("picks", picks.map((game) => game.id).join(","));
      const surpriseUrl = new URL(window.location.href);
      surpriseUrl.search = quizParams.toString();
      window.history.replaceState(null, "", surpriseUrl.href);

      resultsList.replaceChildren(
        ...picks.map((game, index) => buildCard(game, index))
      );

      const topPickArt = getBackdropArt(picks[0]);

      if (topPickArt) {
        paintBackdrop([topPickArt]);
      }

      // The names repeat the cards, so they are for screen readers
      // only: each shuffle is announced with what changed.
      const pickedNames = document.createElement("span");
      pickedNames.className = "visually-hidden";
      pickedNames.textContent =
        ` Now showing ${picks.map((game) => game.name).join(", ")}.`;

      resultsStatus.replaceChildren(
        `Picked at random from ${pool.length} games, not matched to you.`,
        pickedNames
      );
    } catch (error) {
      resultsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load games:", error);
    } finally {
      resultsList.removeAttribute("aria-busy");
    }
  }

  // ===== RESULTS CONTROLS =====

  if (isSurprise) {
    document.querySelector("#results-title").textContent =
      "Three random games to try";
    document.title = "Surprise picks | GameMatch";
    document.querySelector(".results-reset-link").hidden = true;
    shuffleButton.hidden = false;
    shuffleButton.closest(".results-filters").hidden = false;

    // Focus stays on the button so a keyboard player can keep
    // shuffling; the status line announces the new names.
    shuffleButton.addEventListener("click", () => {
      showSurprise(true);
    });

    showSurprise();
  } else {
    // Each button adds the next three below the cards already shown,
    // so earlier picks stay on screen to compare, and focus moves to
    // the first new card.
    moreMatchesButton.addEventListener("click", () => {
      const start = shownMatches;

      shownMatches = Math.min(start + gamesPerBatch, exactGames.length);
      showMatches(start);
      updateResultsUrl();
      focusCard(resultsList.children[start]);
    });

    showCloseButton.addEventListener("click", () => {
      shownClose = Math.min(gamesPerBatch, closeGames.length);
      showCloseMatches(0);
      updateResultsUrl();
      focusCard(closeList.children[0]);
    });

    moreCloseButton.addEventListener("click", () => {
      const start = shownClose;

      shownClose = Math.min(start + gamesPerBatch, closeGames.length);
      showCloseMatches(start);
      updateResultsUrl();
      focusCard(closeList.children[start]);
    });

    loadGames();
  }
}

// ===== GAME DETAILS =====

const detailsContainer = document.querySelector("#game-details");

if (detailsContainer) {
  const detailsStatus = document.querySelector("#game-details-status");
  const detailsTemplate = document.querySelector("#game-details-template");
  const backLink = document.querySelector("#back-to-results");
  const detailsTitle = document.querySelector("#game-details-title");
  const detailsParams = new URLSearchParams(window.location.search);
  const gameId = Number(detailsParams.get("id"));

  // Return to the same quiz answers without keeping the game ID.
  detailsParams.delete("id");

  const fromHome = detailsParams.get("from") === "home";
  detailsParams.delete("from");

  const resultsUrl = new URL("results.html", window.location.href);
  resultsUrl.search = detailsParams.toString();
  backLink.href = resultsUrl.href;

  // From the homepage collection, the way back is the homepage.
  // From "Surprise me", it is the same three random picks.
  if (fromHome) {
    backLink.href = "index.html";
    backLink.textContent = "← Back to home";
  } else if (detailsParams.get("surprise") === "1") {
    backLink.textContent = "← Back to surprise picks";
  } else if (!detailsParams.get("mood")) {
    // No quiz answers came along, so there are no results to go back
    // to (they would be empty); home is the honest way back.
    backLink.href = "index.html";
    backLink.textContent = "← Back to home";
  }

  // A link that leads to no game: a real heading, a plain reason, and
  // a way to find one.
  function showMissingGame(heading, message) {
    detailsTitle.textContent = heading;
    document.title = `${heading} | GameMatch`;
    detailsStatus.textContent = message;
    document.querySelector("#details-missing").hidden = false;
  }

  async function loadGameDetails() {
    if (!gameId) {
      showMissingGame(
        "No game chosen",
        "This page shows one game at a time. Pick one from your results, or find one now."
      );
      detailsContainer.removeAttribute("aria-busy");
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
        showMissingGame(
          "Game not found",
          "This link doesn't match a game in the collection. It may be mistyped or out of date."
        );
        return;
      }

      const content = detailsTemplate.content.cloneNode(true);

      detailsTitle.textContent = game.name;

      // Repeat the fit from the results card when the quiz answers came
      // along and the game is one the results could have shown.
      const answers = {
        time: detailsParams.get("time"),
        company: detailsParams.get("company"),
        mood: detailsParams.get("mood"),
        effort: detailsParams.get("effort")
      };
      const detailsFit = document.querySelector("#details-fit");
      const canExplainFit =
        Object.values(answers).every(Boolean) &&
        game.mood.includes(answers.mood) &&
        (answers.company === "any" || game.company.includes(answers.company));

      if (canExplainFit) {
        detailsFit.querySelector(".game-match-score").textContent =
          `${getMatchScore(game, answers)}/4`;
        detailsFit.querySelector(".details-fit-reason").textContent =
          getMatchExplanation(game, answers);
        detailsFit.hidden = false;
      }
      content.querySelector(".game-description").textContent =
        game.description;
      const developers = Array.isArray(game.developers)
        ? game.developers.filter((name) => {
          return typeof name === "string" && name.trim() !== "";
        })
        : [];

      content.querySelector(".game-developer-row").hidden =
        developers.length === 0;

      content.querySelector(".game-developers").textContent =
        developers.join(", ");

      const genreValue = content.querySelector(".game-genres");
      const excludedGenres = ["indie", "free to play", "early access"];

      const sourceGenres =
        Array.isArray(game.genres) && game.genres.length > 0
          ? game.genres
          : Array.isArray(game.steamGenres)
            ? game.steamGenres
            : [];

      const genres = [...new Set(
        sourceGenres
          .filter((name) => {
            return (
              typeof name === "string" &&
              name.trim() !== "" &&
              !excludedGenres.includes(name.trim().toLowerCase())
            );
          })
          .map((name) => name.trim())
      )].slice(0, 3);

      // Genres read as plain facts beside the developer, not as pills,
      // so nothing on the page looks like a filter that can be tapped.
      content.querySelector(".game-genre-row").hidden = genres.length === 0;
      genreValue.textContent = genres.join(", ");

      const priceValue = content.querySelector(".game-price");

      const hasPrice =
        typeof game.isFree === "boolean" &&
        Number.isInteger(game.priceCents) &&
        game.priceCents >= 0 &&
        game.priceCurrency === "USD" &&
        game.priceCountry === "US" &&
        typeof game.priceCheckedAt === "string" &&
        game.priceCheckedAt !== "";

      if (hasPrice) {
        priceValue.textContent = game.isFree
          ? "Free to play"
          : new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD"
          }).format(game.priceCents / 100);
      } else {
        priceValue.textContent = "Check price on Steam";
      }

      content.querySelector(".game-review-label").textContent =
        game.reviewLabel;
      content.querySelector(".game-review-count").textContent =
        `${game.reviewCount.toLocaleString()} reviews`;

      // Price and reviews are a snapshot, not live data. When both were
      // checked the same day the date is stated once; otherwise each
      // keeps its own.
      const snapshot = content.querySelector(".game-snapshot");

      function checkedOn(date) {
        const time = document.createElement("time");
        time.dateTime = date;
        time.textContent = date;
        return time;
      }

      if (hasPrice && game.priceCheckedAt === game.reviewsCheckedAt) {
        snapshot.append(
          "US price (USD) and reviews checked ",
          checkedOn(game.reviewsCheckedAt),
          "."
        );
      } else if (hasPrice) {
        snapshot.append(
          "US price (USD) checked ",
          checkedOn(game.priceCheckedAt),
          ". Reviews checked ",
          checkedOn(game.reviewsCheckedAt),
          "."
        );
      } else {
        snapshot.append("Reviews checked ", checkedOn(game.reviewsCheckedAt), ".");
      }

      // ===== PRICE HISTORY (BEYOND STEAM) =====
      // Steam shows today's price only. For paid games, CheapShark's
      // records add the lowest price ever seen across major PC stores.
      // It changes rarely, so a dated snapshot stays accurate.
      const history = game.priceHistory;

      const hasHistory =
        game.isFree === false &&
        history &&
        Number.isInteger(history.lowestCents) &&
        typeof history.lowestDate === "string";

      if (hasHistory) {
        const usd = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD"
        });

        const lowestMonth = new Date(
          `${history.lowestDate}T00:00:00Z`
        ).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC"
        });

        const steamCents = hasPrice ? game.priceCents : null;
        const percentBelow =
          steamCents > 0 && history.lowestCents < steamCents
            ? Math.round((1 - history.lowestCents / steamCents) * 100)
            : 0;

        content.querySelector(".game-lowest-row").hidden = false;
        content.querySelector(".game-lowest-price").textContent =
          usd.format(history.lowestCents / 100);
        content.querySelector(".game-lowest-note").textContent =
          percentBelow > 0
            ? `${lowestMonth} · ${percentBelow}% below the Steam price`
            : lowestMonth;

        const source = document.createElement("a");
        source.href = "https://www.cheapshark.com/";
        source.textContent = "CheapShark";

        if (history.checkedAt === game.priceCheckedAt) {
          snapshot.append(" Lowest price from ", source, ".");
        } else {
          snapshot.append(
            " Lowest price from ",
            source,
            ", checked ",
            checkedOn(history.checkedAt),
            "."
          );
        }
      }

      const image = content.querySelector(".gallery-main-image");
      const thumbnails = content.querySelector(".gallery-thumbnails");
      const galleryStatus = content.querySelector(".gallery-status");

      const galleryImages = [];

      // Gameplay leads: screenshots fill the 16:9 frame exactly, while
      // the wider cover art would sit between dark bands. The cover
      // stays available as the last thumbnail.
      if (Array.isArray(game.screenshots)) {
        galleryImages.push(...game.screenshots);
      }

      if (game.headerImage) {
        galleryImages.push({
          thumbnail: game.headerImage,
          full: game.headerImage,
          alt: `${game.name} cover artwork`
        });
      }

      // The first image is what people see first: fetch it ahead of the
      // thumbnails.
      image.fetchPriority = "high";

      let requestedImage = 0;

      // Each screenshot comes in three Steam sizes: 116px (about 6 KB),
      // 600px (about 85 KB) and 1920px (about 470 KB). The strip uses
      // the 116px file, and the large frame fetches only the one size it
      // can show.
      function getStripVersion(galleryImage) {
        return galleryImage.thumbnail.replace(".600x338.", ".116x65.");
      }

      // The 600px file stays sharp until the frame is wider than it can
      // fill. Pixel density is capped at 1.5, so phones keep the 600px
      // file instead of downloading the 1920px one.
      function getFrameVersion(galleryImage) {
        const neededWidth =
          image.clientWidth * Math.min(window.devicePixelRatio, 1.5);

        return neededWidth > 600 ? galleryImage.full : galleryImage.thumbnail;
      }

      function showImage(index) {
        const selectedImage = galleryImages[index];

        requestedImage = index;
        image.hidden = false;
        image.alt = selectedImage.alt;
        galleryStatus.textContent = "";

        if (selectedImage.thumbnail === selectedImage.full) {
          image.src = selectedImage.full;
        } else {
          // Answer at once with the strip's copy, already downloaded,
          // then swap in the sharp version once it has decoded.
          const sharpSource = getFrameVersion(selectedImage);
          image.src = getStripVersion(selectedImage);

          const sharpImage = new Image();
          sharpImage.src = sharpSource;
          sharpImage.decode().then(() => {
            if (requestedImage === index) {
              image.src = sharpSource;
            }
          }).catch(() => {
            // Keep the small copy if the larger image fails.
          });
        }

        thumbnails.querySelectorAll("button").forEach((button, buttonIndex) => {
          button.setAttribute("aria-pressed", String(buttonIndex === index));
        });
      }

      image.addEventListener("error", () => {
        image.hidden = true;
        galleryStatus.textContent =
          "This image could not be loaded. Choose another thumbnail if available.";
      });

      galleryImages.forEach((galleryImage, index) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        const thumbnail = document.createElement("img");

        button.type = "button";
        button.className = "gallery-thumbnail";
        button.setAttribute("aria-label", `Show ${galleryImage.alt}`);

        thumbnail.src = getStripVersion(galleryImage);
        thumbnail.alt = "";
        thumbnail.width = 116;
        thumbnail.height = 65;

        button.addEventListener("click", () => {
          showImage(index);
        });

        button.append(thumbnail);
        item.append(button);
        thumbnails.append(item);
      });

      thumbnails.hidden = galleryImages.length < 2;

      const steamLink = content.querySelector(".game-steam-link");
      steamLink.href = game.steamUrl;
      steamLink.textContent = "View on Steam";

      detailsContainer.replaceChildren(content);

      // Pick the first image only once the frame is on the page, so its
      // width can decide which size to download.
      if (galleryImages.length > 0) {
        showImage(0);
      } else {
        image.hidden = true;
        galleryStatus.textContent = "No images are available for this game.";
      }
      detailsStatus.textContent = "";
      document.title = `${game.name} | GameMatch`;

      // The first screenshot, at the size the gallery frame already
      // downloads (so it costs nothing extra), becomes a soft wash of
      // the game's world behind the top of the page. Games without
      // screenshots fall back to their cover art.
      const backdropSource =
        galleryImages[0] && galleryImages[0].thumbnail !== galleryImages[0].full
          ? getFrameVersion(galleryImages[0])
          : game.headerImage;

      if (backdropSource) {
        paintBackdrop([backdropSource]);
      }
    } catch (error) {
      detailsStatus.textContent =
        "Game information could not be loaded. Please try refreshing the page.";

      console.error("Unable to load game details:", error);
    } finally {
      detailsContainer.removeAttribute("aria-busy");
    }
  }

  loadGameDetails();
}