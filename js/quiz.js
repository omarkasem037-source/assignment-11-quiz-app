export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = Number(numberOfQuestions);
    this.playerName = playerName || "Player";
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const params = new URLSearchParams();
    params.append("amount", this.numberOfQuestions);

    if (this.category) {
      params.append("category", this.category);
    }

    if (this.difficulty) {
      params.append("difficulty", this.difficulty);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Network response was not ok");
    }

    const data = await response.json();

    if (data.response_code !== 0 || !Array.isArray(data.results) || data.results.length === 0) {
      throw new Error("No questions found for the selected options.");
    }

    this.questions = data.results;
    this.numberOfQuestions = this.questions.length;
    return this.questions;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex < 0 || this.currentQuestionIndex >= this.questions.length) {
      return null;
    }
    return this.questions[this.currentQuestionIndex];
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    if (!this.numberOfQuestions) return 0;
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  getHighScores() {
    try {
      const saved = localStorage.getItem("quizHighScores");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  isHighScore(percentage = this.getScorePercentage()) {
    const scores = this.getHighScores();
    if (scores.length < 10) return true;
    const lowestScore = scores[scores.length - 1]?.percentage ?? 0;
    return percentage > lowestScore;
  }

  saveHighScore(percentage = this.getScorePercentage()) {
    const scores = this.getHighScores();
    const newEntry = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage,
      difficulty: this.difficulty,
      date: new Date().toISOString().split("T")[0],
    };

    scores.push(newEntry);
    scores.sort((a, b) => b.percentage - a.percentage || b.score - a.score);
    const topScores = scores.slice(0, 10);

    try {
      localStorage.setItem("quizHighScores", JSON.stringify(topScores));
    } catch {
      // Ignore storage quota errors
    }

    return topScores;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const qualifiesForRecord = this.isHighScore(percentage);

    if (qualifiesForRecord) {
      this.saveHighScore(percentage);
    }

    const highScores = this.getHighScores();

    const leaderboardHtml = highScores
      .map((item, idx) => {
        const rankClass = idx === 0 ? "gold" : idx === 1 ? "silver" : idx === 2 ? "bronze" : "";
        return `
          <li class="leaderboard-item ${rankClass}">
            <span class="leaderboard-rank">#${idx + 1}</span>
            <span class="leaderboard-name">${item.name}</span>
            <span class="leaderboard-score">${item.percentage}%</span>
          </li>
        `;
      })
      .join("");

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          qualifiesForRecord
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ""
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardHtml || '<li class="leaderboard-item"><span class="leaderboard-name">No scores yet</span></li>'}
          </ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart" id="restartQuizBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
