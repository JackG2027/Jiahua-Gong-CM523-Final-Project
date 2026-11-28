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