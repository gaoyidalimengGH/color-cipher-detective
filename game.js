const COLORS = [
  { key: "coral", label: "珊瑚红", hex: "#ff6b5f" },
  { key: "gold", label: "琥珀黄", hex: "#f7bf45" },
  { key: "mint", label: "薄荷绿", hex: "#42c997" },
  { key: "sky", label: "晴空蓝", hex: "#4d9de0" },
  { key: "violet", label: "葡萄紫", hex: "#8c6ee6" },
  { key: "rose", label: "玫瑰粉", hex: "#e76f9d" },
];

const SLOTS = 4;
const MAX_GUESSES = 8;
let secret = [];
let current = [];
let guesses = [];
let status = "playing";
let wins = Number(localStorage.getItem("cipher-color-wins") || 0);

const byId = (id) => document.getElementById(id);

function makeSecret() {
  return Array.from({ length: SLOTS }, () => COLORS[Math.floor(Math.random() * COLORS.length)].key);
}

function scoreGuess(answer, guess) {
  let exact = 0;
  const answerRest = [];
  const guessRest = [];

  answer.forEach((color, index) => {
    if (color === guess[index]) exact += 1;
    else {
      answerRest.push(color);
      guessRest.push(guess[index]);
    }
  });

  let misplaced = 0;
  guessRest.forEach((color) => {
    const match = answerRest.indexOf(color);
    if (match !== -1) {
      misplaced += 1;
      answerRest.splice(match, 1);
    }
  });
  return { exact, misplaced };
}

function dot(color, extraClass = "") {
  const item = COLORS.find((entry) => entry.key === color);
  if (!item) return `<span class="dot dot-empty ${extraClass}" aria-label="空位"></span>`;
  return `<span class="dot ${extraClass}" style="background:${item.hex}" aria-label="${item.label}"></span>`;
}

function feedbackPins(exact, misplaced) {
  return [
    ...Array.from({ length: exact }, () => '<span class="pin exact"></span>'),
    ...Array.from({ length: misplaced }, () => '<span class="pin misplaced"></span>'),
    ...Array.from({ length: SLOTS - exact - misplaced }, () => '<span class="pin"></span>'),
  ].join("");
}

function renderSecret() {
  byId("secret-label").textContent = status === "playing" ? "隐藏色码" : "正确答案";
  byId("secret-dots").innerHTML = Array.from({ length: SLOTS }, (_, index) =>
    status === "playing" ? '<span class="secret-dot">?</span>' : dot(secret[index]),
  ).join("");
}

function renderRows() {
  const completed = guesses.map((guess, index) => `
    <div class="guess-row completed">
      <span class="row-number">${index + 1}</span>
      <div class="row-dots">${guess.colors.map((color) => dot(color)).join("")}</div>
      <div class="feedback" aria-label="${guess.exact}个完全正确，${guess.misplaced}个颜色正确">
        ${feedbackPins(guess.exact, guess.misplaced)}
      </div>
    </div>
  `);

  const active = status === "playing" && guesses.length < MAX_GUESSES
    ? [`<div class="guess-row active-row">
        <span class="row-number">${guesses.length + 1}</span>
        <div class="row-dots">${Array.from({ length: SLOTS }, (_, index) => dot(current[index])).join("")}</div>
        <span class="turn-tag">当前</span>
      </div>`]
    : [];

  const usedRows = completed.length + active.length;
  const empty = Array.from({ length: MAX_GUESSES - usedRows }, (_, index) => `
    <div class="guess-row muted-row">
      <span class="row-number">${usedRows + index + 1}</span>
      <div class="row-dots">${Array.from({ length: SLOTS }, () => dot()).join("")}</div>
    </div>
  `);

  byId("rows").innerHTML = [...completed, ...active, ...empty].join("");
  byId("guess-count").textContent = `${guesses.length} / ${MAX_GUESSES}`;
}

function renderControls() {
  byId("pick-count").textContent = `${current.length}/${SLOTS}`;
  byId("undo").disabled = current.length === 0;
  byId("submit").disabled = current.length !== SLOTS;
  byId("controls").hidden = status !== "playing";
}

function renderResult() {
  const result = byId("result");
  result.hidden = status === "playing";
  result.className = `result-card ${status}`;
  if (status === "playing") return;

  const won = status === "won";
  byId("result-icon").textContent = won ? "✓" : "!";
  byId("result-title").textContent = won ? "解密成功！" : "这次差一点";
  byId("result-copy").textContent = won
    ? `你用了 ${guesses.length} 次猜中密码。`
    : "答案已经揭晓，再挑战一次吧。";
}

function render() {
  byId("win-count").textContent = `胜场 ${wins}`;
  renderSecret();
  renderRows();
  renderControls();
  renderResult();
}

function newGame() {
  secret = makeSecret();
  current = [];
  guesses = [];
  status = "playing";
  render();
}

function chooseColor(color) {
  if (status !== "playing" || current.length >= SLOTS) return;
  current.push(color);
  renderRows();
  renderControls();
}

function submitGuess() {
  if (status !== "playing" || current.length !== SLOTS) return;
  const result = scoreGuess(secret, current);
  guesses.push({ colors: [...current], ...result });
  current = [];

  if (result.exact === SLOTS) {
    status = "won";
    wins += 1;
    localStorage.setItem("cipher-color-wins", String(wins));
  } else if (guesses.length >= MAX_GUESSES) {
    status = "lost";
  }
  render();
}

function setRules(open) {
  byId("modal-backdrop").hidden = !open;
}

byId("palette").innerHTML = COLORS.map((color) => `
  <button class="color-button" style="background:${color.hex}" data-color="${color.key}" aria-label="选择${color.label}"></button>
`).join("");

byId("palette").addEventListener("click", (event) => {
  const button = event.target.closest("[data-color]");
  if (button) chooseColor(button.dataset.color);
});
byId("undo").addEventListener("click", () => {
  current.pop();
  renderRows();
  renderControls();
});
byId("submit").addEventListener("click", submitGuess);
byId("again").addEventListener("click", newGame);
byId("rules-open").addEventListener("click", () => setRules(true));
byId("rules-close").addEventListener("click", () => setRules(false));
byId("rules-ok").addEventListener("click", () => setRules(false));
byId("modal-backdrop").addEventListener("click", (event) => {
  if (event.target === byId("modal-backdrop")) setRules(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setRules(false);
});

newGame();
