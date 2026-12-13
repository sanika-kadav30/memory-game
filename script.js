/* =========================================================
   sanika.kadav — MEMORY MATCH: THE BRAIN GAME
   Complete website & game logic in beginner-friendly JS.
   ========================================================= */

// ---------------------------------------------------------
// 1. GAME CONFIGURATION & CONSTANTS
// ---------------------------------------------------------

const CARD_SYMBOLS = [
  "🌸",
  "🦋",
  "💎",
  "🍓",
  "🦄",
  "🌙",
  "🎀",
  "🧁",
  "🌈",
  "🔮",
  "🌺",
  "🐾",
];

const DIFFICULTY_SETTINGS = {
  easy: { label: "Easy", pairs: 6 },
  medium: { label: "Medium", pairs: 8 },
  hard: { label: "Hard", pairs: 12 },
};

const STORAGE_KEY = "memoryMatchBestScores";

// ---------------------------------------------------------
// 2. GAME STATE VARIABLES
// ---------------------------------------------------------

let currentDifficulty = "easy";
let firstCard = null;
let secondCard = null;
let isBoardLocked = false;

let moves = 0;
let score = 0;
let streak = 0;
let matchedPairs = 0;
let totalPairs = 6;

let secondsElapsed = 0;
let timerIntervalId = null;
let mismatchTimeoutId = null;
let winTimeoutId = null;

let isSoundOn = true;
let audioContext = null;

let bestScores = {
  easy: 0,
  medium: 0,
  hard: 0,
};

// ---------------------------------------------------------
// 3. DOM ELEMENT REFERENCES
// ---------------------------------------------------------

// Website Navigation
const siteNav = document.getElementById("site-nav");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const navLinks = document.querySelectorAll(".nav-link");
const brandHomeBtn = document.getElementById("brand-home");

// Sound Toggle
const soundToggleBtn = document.getElementById("sound-toggle-btn");
const soundIcon = document.getElementById("sound-icon");
const soundLabel = document.getElementById("sound-label");

// Game Screens
const welcomeScreen = document.getElementById("welcome-screen");
const difficultyScreen = document.getElementById("difficulty-screen");
const gameScreen = document.getElementById("game-screen");
const winScreen = document.getElementById("win-screen");

// Game Buttons
const startBtn = document.getElementById("start-btn");
const backToWelcomeBtn = document.getElementById("back-to-welcome-btn");
const difficultyButtons = document.querySelectorAll(".difficulty-option");
const changeDifficultyBtn = document.getElementById("change-difficulty-btn");
const restartBtn = document.getElementById("restart-btn");
const playAgainBtn = document.getElementById("play-again-btn");
const winDifficultyBtn = document.getElementById("win-difficulty-btn");

// Live Game Displays
const gameBoard = document.getElementById("game-board");
const currentDifficultyBadge = document.getElementById("current-difficulty-badge");
const pairsDisplay = document.getElementById("pairs-display");
const timerDisplay = document.getElementById("timer-display");
const movesDisplay = document.getElementById("moves-display");
const scoreDisplay = document.getElementById("score-display");
const bestScoreDisplay = document.getElementById("best-score-display");

// Difficulty & Website Records Displays
const bestEasyEl = document.getElementById("best-easy");
const bestMediumEl = document.getElementById("best-medium");
const bestHardEl = document.getElementById("best-hard");

const recordEasyEl = document.getElementById("record-easy");
const recordMediumEl = document.getElementById("record-medium");
const recordHardEl = document.getElementById("record-hard");
const resetScoresBtn = document.getElementById("reset-scores-btn");
const resetStatusMsg = document.getElementById("reset-status-msg");

// Win Screen Displays
const confettiContainer = document.getElementById("confetti-container");
const newBestBadge = document.getElementById("new-best-badge");
const winMessage = document.getElementById("win-message");
const finalScoreEl = document.getElementById("final-score");
const finalTimeEl = document.getElementById("final-time");
const finalMovesEl = document.getElementById("final-moves");
const finalBestScoreEl = document.getElementById("final-best-score");

// ---------------------------------------------------------
// 4. SCREEN NAVIGATION HELPERS
// ---------------------------------------------------------

function showScreen(targetScreen) {
  const allScreens = [welcomeScreen, difficultyScreen, gameScreen, winScreen];
  allScreens.forEach((screen) => screen.classList.remove("active"));
  targetScreen.classList.add("active");

  if (targetScreen !== gameScreen) {
    stopTimer();
    clearPendingTimeouts();
  }

  if (targetScreen !== winScreen) {
    confettiContainer.innerHTML = "";
  }

  if (targetScreen === difficultyScreen) {
    updateAllBestScoreDisplays();
  }
}

// ---------------------------------------------------------
// 5. LOCAL STORAGE (SAVING, LOADING & RESETTING SCORES)
// ---------------------------------------------------------

function loadBestScores() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      const parsed = JSON.parse(savedData);
      bestScores = {
        easy: Number(parsed.easy) || 0,
        medium: Number(parsed.medium) || 0,
        hard: Number(parsed.hard) || 0,
      };
    }
  } catch (error) {
    console.warn("Could not load best scores from localStorage:", error);
  }
  updateAllBestScoreDisplays();
}

function saveBestScores() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bestScores));
  } catch (error) {
    console.warn("Could not save best scores to localStorage:", error);
  }
}

/**
 * Syncs best scores across the Difficulty screen, Game screen, and Website Records section.
 */
function updateAllBestScoreDisplays() {
  bestEasyEl.textContent = bestScores.easy;
  bestMediumEl.textContent = bestScores.medium;
  bestHardEl.textContent = bestScores.hard;

  recordEasyEl.textContent = bestScores.easy;
  recordMediumEl.textContent = bestScores.medium;
  recordHardEl.textContent = bestScores.hard;

  bestScoreDisplay.textContent = bestScores[currentDifficulty];
}

function resetSavedScores() {
  bestScores = { easy: 0, medium: 0, hard: 0 };
  saveBestScores();
  updateAllBestScoreDisplays();
  playSound("click");
  resetStatusMsg.textContent = "Saved scores have been reset to 0.";
  setTimeout(() => {
    resetStatusMsg.textContent = "";
  }, 3000);
}

// ---------------------------------------------------------
// 6. SOUND EFFECTS (WEB AUDIO API)
// ---------------------------------------------------------

function getAudioContext() {
  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioContext = new AudioCtx();
    }
  }
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

function playTone(frequency, duration, type = "sine", delay = 0, volume = 0.12) {
  if (!isSoundOn) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);

    gainNode.gain.setValueAtTime(0.001, now);
    gainNode.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  } catch (error) {
    // Ignore audio errors on unsupported environments
  }
}

function playSound(effectName) {
  if (!isSoundOn) return;

  switch (effectName) {
    case "click":
      playTone(440, 0.07, "sine", 0, 0.08);
      break;
    case "flip":
      playTone(520, 0.08, "triangle", 0, 0.1);
      break;
    case "match":
      playTone(523.25, 0.14, "sine", 0, 0.13);
      playTone(659.25, 0.2, "sine", 0.09, 0.13);
      break;
    case "mismatch":
      playTone(300, 0.12, "triangle", 0, 0.09);
      playTone(240, 0.16, "triangle", 0.09, 0.09);
      break;
    case "win":
      playTone(523.25, 0.15, "sine", 0, 0.14);
      playTone(659.25, 0.15, "sine", 0.1, 0.14);
      playTone(783.99, 0.15, "sine", 0.2, 0.14);
      playTone(1046.5, 0.35, "sine", 0.3, 0.16);
      break;
  }
}

function toggleSound() {
  isSoundOn = !isSoundOn;
  soundToggleBtn.setAttribute("aria-pressed", String(isSoundOn));

  if (isSoundOn) {
    soundToggleBtn.classList.remove("muted");
    soundIcon.textContent = "🔊";
    soundLabel.textContent = "Sound: On";
    playSound("click");
  } else {
    soundToggleBtn.classList.add("muted");
    soundIcon.textContent = "🔇";
    soundLabel.textContent = "Sound: Off";
  }
}

// ---------------------------------------------------------
// 7. TIMER FUNCTIONS
// ---------------------------------------------------------

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(secondsElapsed);
}

function startTimer() {
  stopTimer();
  secondsElapsed = 0;
  updateTimerDisplay();

  timerIntervalId = setInterval(() => {
    secondsElapsed += 1;
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function clearPendingTimeouts() {
  if (mismatchTimeoutId !== null) {
    clearTimeout(mismatchTimeoutId);
    mismatchTimeoutId = null;
  }
  if (winTimeoutId !== null) {
    clearTimeout(winTimeoutId);
    winTimeoutId = null;
  }
}

// ---------------------------------------------------------
// 8. CARD GENERATION & SHUFFLE LOGIC
// ---------------------------------------------------------

function shuffleArray(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[randomIndex]] = [copy[randomIndex], copy[i]];
  }
  return copy;
}

function buildBoard(difficulty) {
  const settings = DIFFICULTY_SETTINGS[difficulty];
  totalPairs = settings.pairs;

  const chosenSymbols = CARD_SYMBOLS.slice(0, totalPairs);
  const deck = shuffleArray([...chosenSymbols, ...chosenSymbols]);

  gameBoard.innerHTML = "";
  gameBoard.className = `game-board ${difficulty}`;

  deck.forEach((symbol, index) => {
    const cardButton = document.createElement("button");
    cardButton.type = "button";
    cardButton.className = "card";
    cardButton.dataset.symbol = symbol;
    cardButton.dataset.index = index + 1;
    cardButton.setAttribute("aria-label", `Card ${index + 1}, face down`);

    cardButton.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-back">
          <div class="card-back-pattern" aria-hidden="true">✦</div>
        </div>
        <div class="card-face card-front" aria-hidden="true">${symbol}</div>
      </div>
    `;

    cardButton.addEventListener("click", () => handleCardClick(cardButton));
    gameBoard.appendChild(cardButton);
  });
}

// ---------------------------------------------------------
// 9. CORE GAMEPLAY & MATCHING LOGIC
// ---------------------------------------------------------

function startGame(difficulty = currentDifficulty) {
  currentDifficulty = difficulty;
  const settings = DIFFICULTY_SETTINGS[difficulty];

  clearPendingTimeouts();
  stopTimer();

  firstCard = null;
  secondCard = null;
  isBoardLocked = false;
  moves = 0;
  score = 0;
  streak = 0;
  matchedPairs = 0;
  totalPairs = settings.pairs;

  currentDifficultyBadge.textContent = settings.label;
  updateStatsUI();

  buildBoard(difficulty);
  showScreen(gameScreen);
  startTimer();
}

function updateStatsUI() {
  movesDisplay.textContent = moves;
  scoreDisplay.textContent = score;
  pairsDisplay.textContent = `${matchedPairs} / ${totalPairs} Pairs`;
  bestScoreDisplay.textContent = bestScores[currentDifficulty];
}

function handleCardClick(clickedCard) {
  if (isBoardLocked) return;
  if (clickedCard.classList.contains("flipped")) return;
  if (clickedCard.classList.contains("matched")) return;
  if (clickedCard === firstCard) return;

  clickedCard.classList.add("flipped");
  clickedCard.setAttribute("aria-label", `Card showing ${clickedCard.dataset.symbol}`);
  playSound("flip");

  if (!firstCard) {
    firstCard = clickedCard;
    return;
  }

  secondCard = clickedCard;
  moves += 1;
  updateStatsUI();

  checkForMatch();
}

function checkForMatch() {
  const isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;

  if (isMatch) {
    handleMatch();
  } else {
    handleMismatch();
  }
}

function handleMatch() {
  firstCard.classList.add("matched");
  secondCard.classList.add("matched");

  firstCard.setAttribute("aria-label", `${firstCard.dataset.symbol}, matched`);
  secondCard.setAttribute("aria-label", `${secondCard.dataset.symbol}, matched`);

  matchedPairs += 1;
  streak += 1;

  const pointsEarned = 100 + (streak - 1) * 25;
  score += pointsEarned;

  playSound("match");
  updateStatsUI();

  firstCard = null;
  secondCard = null;

  if (matchedPairs === totalPairs) {
    handleWin();
  }
}

function handleMismatch() {
  isBoardLocked = true;
  streak = 0;

  score = Math.max(0, score - 10);
  updateStatsUI();

  firstCard.classList.add("mismatch");
  secondCard.classList.add("mismatch");
  playSound("mismatch");

  mismatchTimeoutId = setTimeout(() => {
    if (firstCard) {
      firstCard.classList.remove("flipped", "mismatch");
      firstCard.setAttribute("aria-label", `Card ${firstCard.dataset.index}, face down`);
    }
    if (secondCard) {
      secondCard.classList.remove("flipped", "mismatch");
      secondCard.setAttribute("aria-label", `Card ${secondCard.dataset.index}, face down`);
    }

    firstCard = null;
    secondCard = null;
    isBoardLocked = false;
    mismatchTimeoutId = null;
  }, 800);
}

// ---------------------------------------------------------
// 10. WINNING LOGIC & CONFETTI CELEBRATION
// ---------------------------------------------------------

function handleWin() {
  stopTimer();

  const previousBest = bestScores[currentDifficulty];
  const isNewBest = score > previousBest;

  if (isNewBest) {
    bestScores[currentDifficulty] = score;
    saveBestScores();
    updateAllBestScoreDisplays();
  }

  winTimeoutId = setTimeout(() => {
    finalScoreEl.textContent = score;
    finalTimeEl.textContent = formatTime(secondsElapsed);
    finalMovesEl.textContent = moves;
    finalBestScoreEl.textContent = bestScores[currentDifficulty];

    if (isNewBest) {
      newBestBadge.classList.remove("hidden");
      winMessage.textContent = `Incredible! You set a new ${DIFFICULTY_SETTINGS[currentDifficulty].label} record!`;
    } else {
      newBestBadge.classList.add("hidden");
      winMessage.textContent = `Great job! You completed ${DIFFICULTY_SETTINGS[currentDifficulty].label} mode in ${moves} moves.`;
    }

    showScreen(winScreen);
    playSound("win");
    launchConfetti();
    winTimeoutId = null;
  }, 450);
}

function launchConfetti() {
  confettiContainer.innerHTML = "";
  const colors = ["#8b5cf6", "#ec4899", "#c4b5fd", "#f9a8d4", "#a855f7", "#fde68a"];
  const pieceCount = 45;

  for (let i = 0; i < pieceCount; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDuration = `${2.4 + Math.random() * 2.2}s`;
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    confettiContainer.appendChild(piece);
  }
}

// ---------------------------------------------------------
// 11. EVENT LISTENERS
// ---------------------------------------------------------

// Website Header & Mobile Navigation
mobileMenuBtn.addEventListener("click", () => {
  const isOpen = siteNav.classList.toggle("open");
  mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    siteNav.classList.remove("open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  });
});

brandHomeBtn.addEventListener("click", () => {
  playSound("click");
});

soundToggleBtn.addEventListener("click", toggleSound);

// Game Navigation & Actions
startBtn.addEventListener("click", () => {
  playSound("click");
  showScreen(difficultyScreen);
});

backToWelcomeBtn.addEventListener("click", () => {
  playSound("click");
  showScreen(welcomeScreen);
});

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => {
    playSound("click");
    startGame(button.dataset.difficulty);
  });
});

changeDifficultyBtn.addEventListener("click", () => {
  playSound("click");
  showScreen(difficultyScreen);
});

restartBtn.addEventListener("click", () => {
  playSound("click");
  startGame(currentDifficulty);
});

playAgainBtn.addEventListener("click", () => {
  playSound("click");
  startGame(currentDifficulty);
});

winDifficultyBtn.addEventListener("click", () => {
  playSound("click");
  showScreen(difficultyScreen);
});

resetScoresBtn.addEventListener("click", resetSavedScores);

// ---------------------------------------------------------
// 12. INITIALIZE ON PAGE LOAD
// ---------------------------------------------------------

loadBestScores();