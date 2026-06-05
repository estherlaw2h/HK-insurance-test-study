const banks = window.QUESTION_BANKS || [
  { id: "paper3", title: "卷三：长期保险", questions: window.QUESTION_BANK || [] },
];
const storageKey = "iiqe-study-progress-v4";

const state = {
  paperId: banks[0]?.id || "paper3",
  mode: "all",
  chapter: "all",
  query: "",
  currentNumber: banks[0]?.questions?.[0]?.number || 0,
  progress: loadProgress(),
};

const els = {
  paperKicker: document.querySelector("#paperKicker"),
  paperFilter: document.querySelector("#paperFilter"),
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
  chapterBoard: document.querySelector("#chapterBoard"),
  wrongSummary: document.querySelector("#wrongSummary"),
  markWrongBtn: document.querySelector("#markWrongBtn"),
  clearWrongBtn: document.querySelector("#clearWrongBtn"),
  retryWrongBtn: document.querySelector("#retryWrongBtn"),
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
  if (!state.progress[state.paperId]) {
    state.progress[state.paperId] = {};
  }
  if (!state.progress[state.paperId][number]) {
    state.progress[state.paperId][number] = {
      selected: "",
      wrong: false,
      totalAttempts: 0,
      wrongAttempts: 0,
      retrying: false,
    };
  }
  const progress = state.progress[state.paperId][number];
  if (progress.attempts && !progress.totalAttempts) progress.totalAttempts = progress.attempts;
  if (typeof progress.totalAttempts !== "number") progress.totalAttempts = 0;
  if (typeof progress.wrongAttempts !== "number") progress.wrongAttempts = progress.wrong ? 1 : 0;
  if (typeof progress.retrying !== "boolean") progress.retrying = false;
  if (typeof progress.selected !== "string") progress.selected = "";
  if (typeof progress.wrong !== "boolean") progress.wrong = false;
  return state.progress[state.paperId][number];
}

function currentBank() {
  return banks.find((bank) => bank.id === state.paperId) || banks[0] || { questions: [], title: "" };
}

function currentQuestions() {
  return currentBank().questions || [];
}

function filteredQuestions() {
  const questions = currentQuestions();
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
  const questions = currentQuestions();
  return questions.find((question) => question.number === state.currentNumber) || questions[0];
}

function setCurrent(number) {
  state.currentNumber = number;
  render();
}

function renderPapers() {
  els.paperFilter.innerHTML = banks
    .map((bank) => `<option value="${bank.id}">${bank.title}</option>`)
    .join("");
  els.paperFilter.value = state.paperId;
}

function renderChapters() {
  const questions = currentQuestions();
  const roots = [...new Set(questions.map((q) => q.chapter.split(".")[0]).filter(Boolean))].sort(
    (a, b) => Number(a) - Number(b)
  );
  els.chapterFilter.innerHTML = [
    `<option value="all">全部章节</option>`,
    ...roots.map((chapter) => `<option value="${chapter}">第 ${chapter} 章</option>`),
  ].join("");
  els.chapterFilter.value = state.chapter;
}

function renderStats() {
  const questions = currentQuestions();
  const answered = questions.filter((q) => progressFor(q.number).selected);
  const wrong = questions.filter((q) => progressFor(q.number).wrong);
  const correct = answered.filter((q) => progressFor(q.number).selected === q.answer);
  els.totalCount.textContent = questions.length;
  els.answeredCount.textContent = answered.length;
  els.wrongCount.textContent = wrong.length;
  els.accuracyRate.textContent = answered.length ? `${Math.round((correct.length / answered.length) * 100)}%` : "0%";
  els.paperKicker.textContent = `${currentBank().title} · 2025 年版`;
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
    const status = progress.wrong ? "错" : progress.selected ? "对" : "";
    const badgeClass = progress.wrong ? "bad" : progress.selected ? "good" : "";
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
  els.statusLabel.textContent = progress.retrying
    ? `错题重做 · 已答 ${progress.totalAttempts} 次 · 错 ${progress.wrongAttempts} 次`
    : progress.selected
      ? progress.wrong
        ? `错题 · 已答 ${progress.totalAttempts} 次 · 错 ${progress.wrongAttempts} 次`
        : `已掌握 · 已答 ${progress.totalAttempts} 次 · 错 ${progress.wrongAttempts} 次`
      : "未作答";
  els.questionText.textContent = question.question;
  els.options.innerHTML = "";

  Object.entries(question.options).forEach(([key, value]) => {
    const letter = key.toUpperCase();
    const button = document.createElement("button");
    button.className = "option";
    if (progress.selected && !progress.retrying) {
      if (letter === question.answer) button.classList.add("correct");
      if (letter === progress.selected && letter !== question.answer) button.classList.add("wrong");
    }
    button.innerHTML = `<span class="letter">${letter}</span><span>${value}</span>`;
    button.addEventListener("click", () => answerQuestion(question, letter));
    els.options.appendChild(button);
  });

  if (progress.retrying) {
    els.feedback.className = "feedback";
    els.feedback.textContent = `错题重做中。历史：已答 ${progress.totalAttempts} 次，错 ${progress.wrongAttempts} 次。`;
  } else if (!progress.selected) {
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

function chapterRoot(question) {
  return question.chapter.split(".")[0] || "其他";
}

function renderChapterBoard() {
  const questions = currentQuestions();
  const groups = new Map();
  questions.forEach((question) => {
    const chapter = chapterRoot(question);
    if (!groups.has(chapter)) groups.set(chapter, []);
    groups.get(chapter).push(question);
  });
  els.chapterBoard.innerHTML = "";
  [...groups.entries()]
    .sort(([a], [b]) => Number(a) - Number(b))
    .forEach(([chapter, items]) => {
      const answered = items.filter((q) => progressFor(q.number).selected);
      const wrong = items.filter((q) => progressFor(q.number).wrong);
      const correct = answered.filter((q) => progressFor(q.number).selected === q.answer && !progressFor(q.number).wrong);
      const attempts = items.reduce((sum, q) => sum + progressFor(q.number).totalAttempts, 0);
      const wrongAttempts = items.reduce((sum, q) => sum + progressFor(q.number).wrongAttempts, 0);
      const accuracy = answered.length ? Math.round((correct.length / answered.length) * 100) : 0;
      const card = document.createElement("div");
      card.className = "chapter-card";
      card.innerHTML = `
        <button type="button">第 ${chapter} 章</button>
        <div class="chapter-metrics">
          <div><span>题量</span><strong>${items.length}</strong></div>
          <div><span>已答</span><strong>${answered.length}</strong></div>
          <div><span>正确率</span><strong>${accuracy}%</strong></div>
          <div><span>当前错题</span><strong>${wrong.length}</strong></div>
          <div><span>作答次数</span><strong>${attempts}</strong></div>
          <div><span>错误次数</span><strong>${wrongAttempts}</strong></div>
        </div>
      `;
      card.querySelector("button").addEventListener("click", () => {
        state.chapter = chapter;
        state.mode = "all";
        document.querySelectorAll("[data-mode]").forEach((item) => item.classList.remove("active"));
        document.querySelector('[data-mode="all"]').classList.add("active");
        state.currentNumber = items[0].number;
        render();
      });
      els.chapterBoard.appendChild(card);
    });
}

function renderWrongSummary() {
  const questions = currentQuestions();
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
        <strong>${question.chapter} · 已答 ${progressFor(question.number).totalAttempts} 次 · 错 ${progressFor(question.number).wrongAttempts} 次</strong>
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
  progress.totalAttempts += 1;
  if (letter !== question.answer) {
    progress.wrongAttempts += 1;
    progress.wrong = true;
  } else {
    progress.wrong = false;
  }
  progress.retrying = false;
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
  renderChapters();
  renderQuestionList(list);
  renderQuestion(list);
  renderChapterBoard();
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

els.paperFilter.addEventListener("change", (event) => {
  state.paperId = event.target.value;
  state.chapter = "all";
  state.query = "";
  els.searchInput.value = "";
  const first = currentQuestions()[0];
  state.currentNumber = first?.number || 0;
  render();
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
  const progress = progressFor(currentQuestion().number);
  progress.wrong = false;
  progress.retrying = false;
  saveProgress();
  render();
});

els.retryWrongBtn.addEventListener("click", () => {
  const question = currentQuestion();
  if (!question) return;
  const progress = progressFor(question.number);
  progress.retrying = true;
  progress.selected = "";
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
  state.progress[state.paperId] = {};
  saveProgress();
  render();
});

renderPapers();
renderChapters();
render();
