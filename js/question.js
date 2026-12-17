export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty;
    this.wrongAnswers = this.questionData.incorrect_answers.map((ans) => this.decodeHtml(ans));
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const combined = [...this.wrongAnswers, this.correctAnswer];
    for (let i = combined.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [combined[i], combined[j]] = [combined[j], combined[i]];
    }
    return combined;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  playTone(isCorrect) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isCorrect ? "sine" : "sawtooth";
      osc.frequency.setValueAtTime(isCorrect ? 660 : 220, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // Ignore audio restrictions
    }
  }

  displayQuestion() {
    const progress = this.getProgress();
    const answersHtml = this.allAnswers
      .map(
        (answer, idx) => `
        <button class="answer-btn" data-answer="${answer.replace(/"/g, "&quot;")}">
          <span class="answer-key">${idx + 1}</span>
          <span class="answer-text">${answer}</span>
        </button>
      `,
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${this.difficulty}">
            <i class="fa-solid fa-face-smile"></i>
            <span>${this.difficulty}</span>
          </div>
          <div class="stat-badge timer" id="timerBadge">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value" id="timerValue">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-${this.allAnswers.length} to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value" id="currentScore">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  handleKeyDown(e) {
    const validKeys = this.allAnswers.map((_, idx) => String(idx + 1));
    if (!validKeys.includes(e.key) || this.answered) return;

    const btnIndex = Number(e.key) - 1;
    const buttons = this.container.querySelectorAll(".answer-btn");
    if (buttons[btnIndex]) {
      this.checkAnswer(buttons[btnIndex]);
    }
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => this.checkAnswer(btn));
    });

    document.addEventListener("keydown", this.handleKeyDown);
  }

  removeEventListeners() {
    document.removeEventListener("keydown", this.handleKeyDown);
  }

  startTimer() {
    const timerValueEl = this.container.querySelector("#timerValue");
    const timerBadgeEl = this.container.querySelector("#timerBadge");

    this.timerInterval = setInterval(() => {
      this.timeRemaining -= 1;
      if (timerValueEl) timerValueEl.textContent = this.timeRemaining;

      if (this.timeRemaining <= 10 && timerBadgeEl) {
        timerBadgeEl.classList.add("warning");
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();
    this.playTone(false);

    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.add("correct");
      } else {
        btn.classList.add("disabled");
      }
    });

    const card = this.container.querySelector(".question-card");
    const answersGrid = this.container.querySelector(".answers-grid");
    if (card && answersGrid) {
      const msg = document.createElement("div");
      msg.className = "time-up-message";
      msg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      answersGrid.insertAdjacentElement("afterend", msg);
    }

    this.animateQuestion(400);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer || "";
    const isCorrect = selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      if (btn !== choiceElement) {
        btn.classList.add("disabled");
      }
    });

    if (isCorrect) {
      choiceElement.classList.remove("disabled");
      choiceElement.classList.add("correct");
      this.quiz.incrementScore();
      this.playTone(true);

      const scoreEl = this.container.querySelector("#currentScore");
      if (scoreEl) scoreEl.textContent = this.quiz.score;
    } else {
      choiceElement.classList.remove("disabled");
      choiceElement.classList.add("wrong");
      this.highlightCorrectAnswer();
      this.playTone(false);
    }

    this.animateQuestion(400);
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      if (btn.dataset.answer.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btn.classList.remove("disabled");
        btn.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();
    if (hasMore) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      const restartBtn = this.container.querySelector("#restartQuizBtn");
      if (restartBtn && typeof this.onQuizEnd === "function") {
        restartBtn.addEventListener("click", this.onQuizEnd);
      }
    }
  }

  animateQuestion(duration = 400) {
    setTimeout(() => {
      const card = this.container.querySelector(".question-card");
      if (card) {
        card.classList.add("exit");
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}
