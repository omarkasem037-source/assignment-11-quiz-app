import Quiz from "./quiz.js";
import Question from "./question.js";

// ============================================
//! 1. VARIABLES (المتغيرات وعناصر الـ DOM)
// ============================================
const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.querySelector(".questions-container");

let currentQuiz = null;

// ============================================
//! 2. EVENTS (الأحداث)
// ============================================
if (startQuizBtn) {
  startQuizBtn.addEventListener("click", startQuiz);
}

if (questionsNumber) {
  questionsNumber.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      startQuiz();
    }
  });
}

// ============================================
//! 3. FUNCTIONS (الدوال)
// ============================================
function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay" id="loadingOverlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const overlay = document.getElementById("loadingOverlay");
  if (overlay) {
    overlay.remove();
  }
}

function resetToStart() {
  questionsContainer.innerHTML = "";
  if (quizOptionsForm) {
    quizOptionsForm.reset();
    quizOptionsForm.classList.remove("hidden");
  }
  if (categoryInput) categoryInput.value = "";
  if (difficultyOptions) difficultyOptions.value = "easy";
  currentQuiz = null;
}

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message || "Failed to load questions. Please try again."}</p>
      <button class="btn-play retry-btn" id="retryQuizBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;

  const retryBtn = document.getElementById("retryQuizBtn");
  if (retryBtn) {
    retryBtn.addEventListener("click", resetToStart);
  }
}

function validateForm() {
  const rawValue = questionsNumber ? questionsNumber.value.trim() : "";
  const num = Number(rawValue);

  if (!rawValue || Number.isNaN(num)) {
    return { isValid: false, error: "Please enter the number of questions." };
  }
  if (num < 1) {
    return { isValid: false, error: "Number of questions must be at least 1." };
  }
  if (num > 50) {
    return { isValid: false, error: "Number of questions cannot exceed 50." };
  }

  return { isValid: true, error: null };
}

function showFormError(message) {
  const existingError = quizOptionsForm.querySelector(".form-error");
  if (existingError) {
    existingError.remove();
  }

  const errorDiv = document.createElement("div");
  errorDiv.className = "form-error";
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

  if (startQuizBtn && startQuizBtn.parentNode) {
    startQuizBtn.parentNode.insertBefore(errorDiv, startQuizBtn);
  }

  setTimeout(() => {
    errorDiv.style.transition = "opacity 0.4s ease";
    errorDiv.style.opacity = "0";
    setTimeout(() => errorDiv.remove(), 400);
  }, 3000);
}

async function startQuiz() {
  const validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  const playerName = playerNameInput ? playerNameInput.value.trim() : "";
  const category = categoryInput ? categoryInput.value : "";
  const difficulty = difficultyOptions ? difficultyOptions.value : "easy";
  const numQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numQuestions, playerName);

  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (!currentQuiz.questions.length) {
      showError("No questions returned from API.");
      return;
    }

    const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
    firstQuestion.displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || "Failed to load questions. Please try again.");
  }
}
