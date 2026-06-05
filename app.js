const questions = window.QUESTION_BANK || [];
const storageKey = "long-term-insurance-study-v1";

const state = {
  mode: "all",
  chapter: "all",
  query: "",
  currentNumber: questions[0]?.number || 0,
  progress: loadProgress(),
};

const els = {
  totalCount: document.querySelector("#totalCount"),
  answeredCount: document.querySelector("#answeredCount"),
  wrongCount: document.querySelector("#wrongCount"),
  accuracyRate: document.querySelector("#accuracyRate"),
  chapterFilter: document.querySelector("#chapterFilter"),
  searchInput: document.querySelector("#searchInput"),
  questionList: document.querySelector("#questionList"),
  prevBtn: document.querySelector("#prevBtn"),
  nextBtn: document.querySelector("#nextBtn"),
  positionLabel: document.querySelector("#positionLabel"),
  questionNumber: document.querySelector("#questionNumber"),
  chapterLabel: document.querySelector("#chapterLabel"),
  statusLabel: document.querySelector("#statusLabel"),
  questionText: document.querySelector("#questionText"),
  options: document.querySelector("#options"),
  feedback: document.querySelector("#feedback"),
  wrongSummary: document.querySelector("#wrongSummary"),
  markWrongBtn: document.querySelector("#markWrongBtn"),
  clearWrongBtn: document.querySelector("#clearWrongBtn"),
  shuffleBtn: document.querySelector("#shuffleBtn"),
  resetBtn: document.querySelector("#resetBtn"),
};

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveProgress() {
  localStorage.setItem(storageKey, JSON.stringify(state.progress));
}

function progressFor(number) {
  if (!state.progress[number]) {
    state.progress[number] = { selected: "", wrong: false, attempts: 0 };
  }
  return state.progress[number];
}

function filteredQuestions() {
  const query = state.query.trim().toLowerCase();
  return questions.filter((question) => {
    const progress = progressFor(question.number);
    if (state.mode === "wrong" && !progress.wrong) return false;
    if (state.mode === "unanswered" && progress.selected) return false;
    if (state.chapter !== "all" && !question.chapter.startsWith(state.chapter)) return false;
    if (!query) return true;
    const haystack = [
      question.number,
      question.chapter,
      question.question,
      ...Object.values(question.options),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

function currentQuestion() {
  return questions.find((question) => question.number === state.currentNumber) || questions[0];
}

function setCurrent(number) {
  state.currentNumber = number;
  render();
}

function renderChapters() {
  const roots = [...new Set(questions.map((q) => q.chapter.split(".")[0]).filter(Boolean))].sort(
    (a, b) => Number(a) - Number(b)
  );
  els.chapterFilter.innerHTML = [
    `<option value="all">全部章节</option>`,
    ...roots.map((chapter) => `<option value="${chapter}">第 ${chapter} 章</option>`),
  ].join("");
}

function renderStats() {
  const answered = questions.filter((q) => progressFor(q.number).selected);
  const wrong = questions.filter((q) => progressFor(q.number).wrong);
  const correct = answered.filter((q) => progressFor(q.number).selected === q.answer);
  els.totalCount.textContent = questions.length;
  els.answeredCount.textContent = answered.length;
  els.wrongCount.textContent = wrong.length;
  els.accuracyRate.textContent = answered.length ? `${Math.round((correct.length / answered.length) * 100)}%` : "0%";
}

function renderQuestionList(list) {
  els.questionList.innerHTML = "";
  if (!list.length) {
    els.questionList.innerHTML = `<p class="empty">没有符合条件的题目。</p>`;
    return;
  }
  const fragment = document.createDocumentFragment();
  list.forEach((question) => {
    const progress = progressFor(question.number);
    const button = document.createElement("button");
    if (question.number === state.currentNumber) button.classList.add("active");
    const status = progress.selected ? (progress.selected === question.answer ? "对" : "错") : "";
    const badgeClass = progress.selected ? (progress.selected === question.answer ? "good" : "bad") : "";
    button.innerHTML = `
      <strong>${question.number}</strong>
      <small>${question.chapter}</small>
      ${status ? `<span class="badge ${badgeClass}">${status}</span>` : `<span></span>`}
    `;
    button.addEventListener("click", () => setCurrent(question.number));
    fragment.appendChild(button);
  });
  els.questionList.appendChild(fragment);
}

function renderQuestion(list) {
  const question = currentQuestion();
  if (!question) return;
  const progress = progressFor(question.number);
  const position = list.findIndex((item) => item.number === question.number) + 1;

  els.positionLabel.textContent = `第 ${Math.max(position, 1)} / ${Math.max(list.length, 1)} 题`;
  els.questionNumber.textContent = `第 ${question.number} 题`;
  els.chapterLabel.textContent = `章节 ${question.chapter}`;
  els.statusLabel.textContent = progress.selected
    ? progress.selected === question.answer
      ? "已答对"
      : "已答错"
    : "未作答";
  els.questionText.textContent = question.question;
  els.options.innerHTML = "";

  Object.entries(question.options).forEach(([key, value]) => {
    const letter = key.toUpperCase();
    const button = document.createElement("button");
    button.className = "option";
    if (progress.selected) {
      if (letter === question.answer) button.classList.add("correct");
      if (letter === progress.selected && letter !== question.answer) button.classList.add("wrong");
    }
    button.innerHTML = `<span class="letter">${letter}</span><span>${value}</span>`;
    button.addEventListener("click", () => answerQuestion(question, letter));
    els.options.appendChild(button);
  });

  if (!progress.selected) {
    els.feedback.className = "feedback";
    els.feedback.textContent = "选择一个答案后会立即显示结果。";
  } else if (progress.selected === question.answer) {
    els.feedback.className = "feedback good";
    els.feedback.textContent = `回答正确，答案是 ${question.answer}。`;
  } else {
    els.feedback.className = "feedback bad";
    els.feedback.textContent = `回答错误，你选了 ${progress.selected}，正确答案是 ${question.answer}。`;
  }
}

function renderWrongSummary() {
  const wrong = questions.filter((q) => progressFor(q.number).wrong);
  if (!wrong.length) {
    els.wrongSummary.innerHTML = `<p class="empty">错题本为空。答错的题会自动加入，也可以手动加入。</p>`;
    return;
  }
  els.wrongSummary.innerHTML = "";
  wrong.slice(0, 30).forEach((question) => {
    const item = document.createElement("div");
    item.className = "wrong-item";
    item.innerHTML = `
      <button type="button">第 ${question.number} 题</button>
      <div>
        <strong>${question.chapter}</strong>
        <p>${question.question}</p>
      </div>
    `;
    item.querySelector("button").addEventListener("click", () => setCurrent(question.number));
    els.wrongSummary.appendChild(item);
  });
}

function answerQuestion(question, letter) {
  const progress = progressFor(question.number);
  progress.selected = letter;
  progress.attempts += 1;
  progress.wrong = letter !== question.answer;
  saveProgress();
  render();
}

function move(delta) {
  const list = filteredQuestions();
  if (!list.length) return;
  const index = Math.max(0, list.findIndex((q) => q.number === state.currentNumber));
  const next = list[(index + delta + list.length) % list.length];
  setCurrent(next.number);
}

function render() {
  const list = filteredQuestions();
  if (list.length && !list.some((q) => q.number === state.currentNumber)) {
    state.currentNumber = list[0].number;
  }
  renderStats();
  renderQuestionList(list);
  renderQuestion(list);
  renderWrongSummary();
}

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-mode]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    state.mode = button.dataset.mode;
    render();
  });
});

els.chapterFilter.addEventListener("change", (event) => {
  state.chapter = event.target.value;
  render();
});

els.searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  render();
});

els.prevBtn.addEventListener("click", () => move(-1));
els.nextBtn.addEventListener("click", () => move(1));

els.markWrongBtn.addEventListener("click", () => {
  progressFor(currentQuestion().number).wrong = true;
  saveProgress();
  render();
});

els.clearWrongBtn.addEventListener("click", () => {
  progressFor(currentQuestion().number).wrong = false;
  saveProgress();
  render();
});

els.shuffleBtn.addEventListener("click", () => {
  const list = filteredQuestions();
  if (!list.length) return;
  const next = list[Math.floor(Math.random() * list.length)];
  setCurrent(next.number);
});

els.resetBtn.addEventListener("click", () => {
  if (!confirm("确定清空所有答题记录和错题本吗？")) return;
  state.progress = {};
  saveProgress();
  render();
});

renderChapters();
render();
