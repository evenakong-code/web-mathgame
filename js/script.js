// ========================================================
// 1. DATA DAN STATE GLOBAL
// ========================================================
const COLOR_PALETTES = [
    {
        name: "Lava Merah",
        primary: "#ff6b6b", // Merah Muda
        secondary: "#ffeaa7", // Kuning Muda
        accent: "#ff9a9e", // Gradasi
        question_bg: "#ffeaa7",
    },
    {
        name: "Langit Biru",
        primary: "#45b7d1", // Biru Muda
        secondary: "#a8edea", // Tosca Muda
        accent: "#4ecdc4", // Gradasi
        question_bg: "#a8edea",
    },
    {
        name: "Hutan Hijau",
        primary: "#96ceb4", // Hijau Mint
        secondary: "#dff9fb", // Biru Sangat Muda
        accent: "#48bb78", // Gradasi
        question_bg: "#dff9fb",
    },
    {
        name: "Bintang Ungu",
        primary: "#764ba2", // Ungu Tua
        secondary: "#fecfef", // Pink Muda
        accent: "#667eea", // Gradasi
        question_bg: "#fecfef",
    }
];

let currentPalette;

const GAME_RULES = {
  // Aturan Level (tetap sama)
  addition: {
    easy: { maxNum: 10, optionRange: 3 },
    medium: { maxNum: 25, optionRange: 5 },
    hard: { maxNum: 50, optionRange: 7 },
  },
  subtraction: {
    easy: { maxNum: 15, optionRange: 4 },
    medium: { maxNum: 30, optionRange: 6 },
    hard: { maxNum: 60, optionRange: 8 },
  },
  multiplication: {
    easy: { maxNum: 5, optionRange: 5 },
    medium: { maxNum: 9, optionRange: 8 },
    hard: { maxNum: 12, optionRange: 12 },
  },
  division: {
    easy: { maxNum: 4, optionRange: 5 },
    medium: { maxNum: 7, optionRange: 8 },
    hard: { maxNum: 10, optionRange: 10 },
  },
};

const OPERATION_NAMES = {
  addition: "Penjumlahan",
  subtraction: "Pengurangan",
  multiplication: "Perkalian",
  division: "Pembagian",
};

const MAX_QUESTIONS = 10;
const TIME_PER_QUESTION = 30;

let currentQuestion = {};
let score = 0;
let questionNumber = 1;
let correctCount = 0;
let answered = false;
let currentOperation = "addition";
let currentLevel = "easy";
let timerInterval;

const views = {
  home: document.getElementById("home-view"),
  level: document.getElementById("level-view"),
  game: document.getElementById("game-view"),
};

// ========================================================
// 2. THEME AND PALETTE MANAGEMENT 🌟 BARU
// ========================================================
function applyRandomPalette() {
    currentPalette = COLOR_PALETTES[Math.floor(Math.random() * COLOR_PALETTES.length)];
    const root = document.documentElement;
    
    root.style.setProperty('--palette-primary', currentPalette.primary);
    root.style.setProperty('--palette-secondary', currentPalette.secondary);
    root.style.setProperty('--palette-accent-light', currentPalette.accent);
    root.style.setProperty('--palette-question-bg', currentPalette.question_bg);
    
    // Set body background gradient
    document.body.style.background = `
        linear-gradient(45deg, 
            ${currentPalette.primary} 0%, 
            ${currentPalette.secondary} 25%, 
            ${currentPalette.secondary} 75%, 
            ${currentPalette.accent} 100%
        )
    `;
}

function setInitialTheme() {
    const savedTheme = localStorage.getItem('theme');
    const themeIcon = document.getElementById('theme-icon');
    
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        if (themeIcon) themeIcon.textContent = '☀️';
    } else {
        if (themeIcon) themeIcon.textContent = '🌙';
    }
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-theme');
    const themeIcon = document.getElementById('theme-icon');

    if (isDark) {
        localStorage.setItem('theme', 'dark');
        if (themeIcon) themeIcon.textContent = '☀️';
    } else {
        localStorage.setItem('theme', 'light');
        if (themeIcon) themeIcon.textContent = '🌙';
    }
}

// ========================================================
// 3. VIEW MANAGEMENT (Navigasi Halaman)
// ========================================================
function changeView(activeView) {
  clearInterval(timerInterval);

  Object.keys(views).forEach((key) => {
    views[key].classList.remove("active");
  });
  if (views[activeView]) {
    views[activeView].classList.add("active");
  }

  if (activeView === 'level') {
      document.getElementById("current-op-display").textContent =
        OPERATION_NAMES[currentOperation];
  }
}

function showHomeView() {
  changeView("home");
  applyRandomPalette(); // Terapkan palet baru saat kembali ke Home View
}

function showLevelView(operation) {
  if (operation) {
    currentOperation = operation;
  }
  changeView("level");
}

function showResults() {
  clearInterval(timerInterval);
  
  const totalQuestions = MAX_QUESTIONS;
  const wrongCount = totalQuestions - correctCount;

  const gameContainer = document.querySelector('.game-container');
  gameContainer.innerHTML = `
      <div id="result-view" class="view active result-view">
          <h2 class="title">🎉 Kuis Selesai! 🎉</h2>
          <p class="subtitle">Hasil Latihan ${OPERATION_NAMES[currentOperation]} (Level ${currentLevel.toUpperCase()})</p>

          <div class="result-summary">
              <div class="summary-item correct">
                  <h3>BENAR</h3>
                  <p>${correctCount} / ${totalQuestions}</p>
              </div>
              <div class="summary-item wrong">
                  <h3>SALAH</h3>
                  <p>${wrongCount}</p>
              </div>
              <div class="summary-item score">
                  <h3>SKOR AKHIR</h3>
                  <p class="final-score">${score}</p>
              </div>
          </div>
          
          <button class="next-btn" onclick="window.location.reload()">Mulai Baru</button>
      </div>
  `;
}


function startGame(level) {
  currentLevel = level;
  score = 0;
  questionNumber = 1;
  correctCount = 0;
  
  if (!document.getElementById("question-area")) {
    window.location.reload(); 
    return;
  }

  document.getElementById("score").textContent = score;
  document.getElementById("question-number").textContent = questionNumber;
  document.getElementById("correct-count").textContent = correctCount;

  changeView("game");
  generateQuestion();
}

// ========================================================
// 4. LOGIKA GAME & TIMER
// ========================================================

function startTimer() {
  clearInterval(timerInterval);
  let timeLeft = TIME_PER_QUESTION;
  const timerDisplay = document.getElementById('timer-display');
  
  if (!timerDisplay) {
      const scoreBoard = document.querySelector('.score-board');
      const timerHtml = `
          <div class="score-item timer-item">
              <div class="score-label">Waktu Tersisa</div>
              <div class="score-value" id="timer-display">${timeLeft}s</div>
          </div>
      `;
      if (scoreBoard) {
          scoreBoard.insertAdjacentHTML('afterbegin', timerHtml);
      }
  }

  const currentTimerDisplay = document.getElementById('timer-display');

  timerInterval = setInterval(() => {
    timeLeft--;
    if (currentTimerDisplay) {
        currentTimerDisplay.textContent = `${timeLeft}s`;
        
        if (timeLeft <= 10) {
            currentTimerDisplay.style.color = '#e53e3e';
        } else {
            currentTimerDisplay.style.color = '#2d3748';
        }
    }

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      handleTimeout();
    }
  }, 1000);
}

function handleTimeout() {
    answered = true;
    const feedback = document.getElementById("feedback");
    feedback.textContent = `⏰ Waktu habis! Jawabannya adalah ${currentQuestion.answer}.`;
    feedback.className = "feedback wrong";

    const buttons = document.querySelectorAll("#game-view .answer-btn");
    buttons.forEach((btn) => {
        btn.disabled = true;
        if (parseInt(btn.textContent) === currentQuestion.answer) {
            btn.classList.add("correct");
        }
    });
    
    document.getElementById("next-btn").disabled = false;
    setTimeout(nextQuestion, 2000); 
}

function generateQuestion() {
  if (questionNumber > MAX_QUESTIONS) {
      showResults();
      return;
  }
  
  startTimer();

  const rules = GAME_RULES[currentOperation][currentLevel];
  let num1, num2, answer, questionText, symbol;

  switch (currentOperation) {
    case "addition":
      num1 = Math.floor(Math.random() * rules.maxNum) + 1;
      num2 = Math.floor(Math.random() * (rules.maxNum - num1)) + 1;
      answer = num1 + num2;
      symbol = "+";
      break;

    case "subtraction":
      num1 = Math.floor(Math.random() * rules.maxNum) + 5;
      num2 = Math.floor(Math.random() * num1) + 1;
      answer = num1 - num2;
      symbol = "-";
      break;

    case "multiplication":
      num1 = Math.floor(Math.random() * rules.maxNum) + 1;
      num2 = Math.floor(Math.random() * rules.maxNum) + 1;
      answer = num1 * num2;
      symbol = "×";
      break;

    case "division":
      answer = Math.floor(Math.random() * rules.maxNum) + 1;
      num2 = Math.floor(Math.random() * 9) + 1;
      num1 = answer * num2;
      symbol = "÷";
      break;
  }

  currentQuestion = { num1, num2, answer, operation: currentOperation };

  questionText = `${num1} ${symbol} ${num2} = ?`;
  document.getElementById("question-text").textContent = questionText;

  updateVisualMath(num1, num2, symbol);
  generateAnswerOptions(answer, rules.optionRange);

  answered = false;
  document.getElementById("feedback").textContent = "";
  document.getElementById("next-btn").disabled = true;

  const buttons = document.querySelectorAll("#game-view .answer-btn");
  buttons.forEach((btn) => {
    btn.classList.remove("correct", "wrong");
    btn.disabled = false;
  });

  const questionArea = document.getElementById("question-area");
  if (questionArea) {
    questionArea.classList.remove("fade-in");
    setTimeout(() => {
      questionArea.classList.add("fade-in");
    }, 10);
  }
}

function updateVisualMath(num1, num2, symbol) {
  const visualMath = document.getElementById("visual-math");
  
  const isComplex = num1 > 10 || num2 > 10 || currentOperation === "multiplication" || currentOperation === "division";

  if (isComplex) {
    visualMath.innerHTML = `
					<div class="number-display">${num1}</div>
					<div class="operation-symbol">${symbol}</div>
					<div class="number-display">${num2}</div>
					<div class="equals-sign">=</div>
					<div class="number-display">?</div>
				`;
    return;
  }

  visualMath.innerHTML = `
      <div class="number-group" id="first-number"></div>
      <div class="plus-sign">+</div>
      <div class="number-group" id="second-number"></div>
      <div class="equals-sign">=</div>
      <div class="number-group">
        <span style="font-size: 2rem; color: #4a5568">?</span>
      </div>
    `;

  const newFirstGroup = document.getElementById("first-number");
  const newSecondGroup = document.getElementById("second-number");

  if (newFirstGroup && newSecondGroup) {
    for (let i = 0; i < num1; i++) {
      const dot = document.createElement("div");
      dot.className = "dot";
      dot.style.backgroundColor = "#4299e1";
      newFirstGroup.appendChild(dot);
    }

    for (let i = 0; i < num2; i++) {
      const dot = document.createElement("div");
      dot.className = "dot";
      dot.style.backgroundColor = "#48bb78";
      newSecondGroup.appendChild(dot);
    }

    const operationSymbol = document.querySelector("#visual-math .plus-sign");
    if (operationSymbol) {
      operationSymbol.textContent = symbol;
      operationSymbol.className = "operation-symbol";
    }
  }
}

function generateAnswerOptions(correctAnswer, optionRange) {
  const options = [correctAnswer];

  while (options.length < 4) {
    let deviation = Math.floor(Math.random() * (optionRange * 2)) - optionRange;
    let wrongAnswer = correctAnswer + deviation;

    if (
      wrongAnswer > 0 &&
      wrongAnswer <= correctAnswer + 20 &&
      !options.includes(wrongAnswer)
    ) {
      options.push(wrongAnswer);
    }
  }

  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  const buttons = document.querySelectorAll("#game-view .answer-btn");
  buttons.forEach((btn, index) => {
    btn.textContent = options[index];
    btn.onclick = () => checkAnswer(options[index]);
  });
}

function checkAnswer(selectedAnswer) {
  if (answered) return;
  clearInterval(timerInterval);

  answered = true;
  const buttons = document.querySelectorAll("#game-view .answer-btn");
  const feedback = document.getElementById("feedback");

  const correctSound = document.getElementById("sound-correct");
  const wrongSound = document.getElementById("sound-wrong");

  buttons.forEach((btn) => {
    btn.disabled = true;
    const btnValue = parseInt(btn.textContent);

    if (btnValue === currentQuestion.answer) {
      btn.classList.add("correct");
    } else if (btnValue === selectedAnswer) {
      btn.classList.add("wrong");
    }
  });

  if (selectedAnswer === currentQuestion.answer) {
    const encouragements = [
      "🎉 Benar sekali! Hebat!",
      "⭐ Luar biasa! Kamu pintar!",
      "🌟 Bagus sekali! Terus semangat!",
      "🎊 Fantastis! Kamu juara!",
      "🏆 Sempurna! Kamu amazing!",
    ];
    feedback.textContent =
      encouragements[Math.floor(Math.random() * encouragements.length)];
    feedback.className = "feedback correct";
    score += 10;
    correctCount++;
    createConfetti();

    if (correctSound) {
      correctSound.currentTime = 0;
      correctSound.play();
    }

    document.getElementById("score").textContent = score;
    document.getElementById("correct-count").textContent = correctCount;
  } else {
    feedback.textContent = `😊 Belum tepat! Jawabannya adalah ${currentQuestion.answer}. Ayo coba ${OPERATION_NAMES[currentOperation]} lagi!`;
    feedback.className = "feedback wrong";

    if (wrongSound) {
      wrongSound.currentTime = 0;
      wrongSound.play();
    }
  }

  document.getElementById("next-btn").disabled = false;
}

function nextQuestion() {
  const questionArea = document.querySelector(".question-area");
  if (questionArea) {
    questionArea.classList.remove("fade-in");
  }
  
  if (questionNumber < MAX_QUESTIONS) {
    questionNumber++;
    document.getElementById("question-number").textContent = questionNumber;
    generateQuestion();
  } else {
    showResults();
  }
}

// ========================================================
// 5. ANIMATION & INITIALIZATION (Tidak Berubah)
// ========================================================

function createConfetti() {
  const celebration = document.getElementById("celebration");
  const colors = [
    "#ffd700",
    "#ff6b6b",
    "#4ecdc4",
    "#45b7d1",
    "#96ceb4",
    "#feca57",
  ];

  for (let i = 0; i < 50; i++) {
    const confetti = document.createElement("div");
    confetti.className = "confetti";
    confetti.style.left = Math.random() * 100 + "%";
    confetti.style.backgroundColor =
      colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDelay = Math.random() * 3 + "s";
    celebration.appendChild(confetti);

    setTimeout(() => {
      confetti.remove();
    }, 3000);
  }
}

function initializeAnimations() {
  createFloatingShapes();
  createBubbles();
}

function createFloatingShapes() {
  const shapesContainer = document.getElementById("floating-shapes");
  const shapes = ["circle", "triangle", "square", "star"];
  const shapeContents = ["", "", "", "⭐"];

  for (let i = 0; i < 15; i++) {
    const shape = document.createElement("div");
    const shapeType = shapes[Math.floor(Math.random() * shapes.length)];
    const shapeIndex = shapes.indexOf(shapeType);

    shape.className = `floating-shape shape-${shapeType}`;

    if (shapeType === "star") {
      shape.textContent = shapeContents[shapeIndex];
    } else {
      const size = Math.random() * 40 + 20;
      shape.style.width = size + "px";
      shape.style.height = size + "px";
    }

    shape.style.left = Math.random() * 100 + "%";
    shape.style.top = Math.random() * 100 + "%";
    shape.style.animationDelay = Math.random() * 15 + "s";
    shape.style.animationDuration = Math.random() * 10 + 10 + "s";

    shapesContainer.appendChild(shape);
  }
}

function createBubbles() {
  const bubblesContainer = document.getElementById("bubbles");

  function addBubble() {
    const bubble = document.createElement("div");
    bubble.className = "bubble";

    const size = Math.random() * 60 + 20;
    bubble.style.width = size + "px";
    bubble.style.height = size + "px";
    bubble.style.left = Math.random() * 100 + "%";
    bubble.style.animationDuration = Math.random() * 6 + 8 + "s";

    bubblesContainer.appendChild(bubble);

    setTimeout(() => {
      bubble.remove();
    }, 14000);
  }

  for (let i = 0; i < 8; i++) {
    setTimeout(() => addBubble(), i * 1000);
  }

  setInterval(addBubble, 2000);
}

// Mulai di Home View dan inisialisasi animasi
window.onload = () => {
  applyRandomPalette(); // 🌟 TERAPKAN PALET WARNA SEBELUM MEMUAT TEMA
  setInitialTheme();
  showHomeView();
  initializeAnimations();
};