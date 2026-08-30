(() => {
  "use strict";

  const state = {
    allCards: [],
    visibleCards: [],
    currentIndex: 0,
    flipped: false,
    randomNext: localStorage.getItem("curious-kids-random-next") === "true",
    completed: new Set(JSON.parse(localStorage.getItem("curious-kids-completed") || "[]"))
  };

  const $ = (selector) => document.querySelector(selector);
  const ageFilter = $("#ageFilter");
  const themeFilter = $("#themeFilter");
  const typeFilter = $("#typeFilter");
  const cardArea = $("#cardArea");
  const flipButton = $("#flipButton");
  const previousButton = $("#previousButton");
  const nextButton = $("#nextButton");
  const randomNextToggle = $("#randomNextToggle");
  const randomNextStatus = $("#randomNextStatus");
  const switchControl = randomNextToggle.closest(".switch-control");
  const randomButton = $("#randomButton");
  const clearButton = $("#clearButton");
  const resultCount = $("#resultCount");
  const doneCount = $("#doneCount");
  const totalCount = $("#totalCount");
  const toast = $("#toast");

  const TYPE_LABELS = {
    point: "找一找",
    choose: "想一想",
    sort: "分一分",
    act: "動一動",
    talk: "說一說",
    compare: "比一比",
    count: "數一數",
    sequence: "排一排",
    safety: "安全小提醒",
    imagine: "想像一下"
  };

  function saveCompleted() {
    localStorage.setItem("curious-kids-completed", JSON.stringify([...state.completed]));
    updateProgress();
  }

  function updateProgress() {
    doneCount.textContent = state.completed.size;
    totalCount.textContent = state.allCards.length || 500;
  }

  function updateNextMode() {
    randomNextToggle.checked = state.randomNext;
    randomNextToggle.setAttribute("aria-checked", String(state.randomNext));
    randomNextStatus.textContent = state.randomNext ? "開" : "關";
    switchControl.classList.toggle("is-on", state.randomNext);
    nextButton.setAttribute("aria-label", state.randomNext ? "隨機下一張" : "下一張");
    nextButton.title = state.randomNext ? "隨機下一張" : "下一張";
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function validateCards(cards) {
    if (!Array.isArray(cards) || cards.length !== 500) {
      throw new Error(`卡片資料數量應為 500 張，目前是 ${Array.isArray(cards) ? cards.length : 0} 張。`);
    }
    const required = ["id", "age", "theme", "type", "prompt_zh", "prompt_en", "answer_zh", "answer_en", "parent_tip", "illustration"];
    cards.forEach((card, index) => {
      required.forEach((key) => {
        if (typeof card[key] !== "string" || !card[key].trim()) throw new Error(`第 ${index + 1} 張卡缺少 ${key}。`);
      });
    });
    return cards;
  }

  function populateFilters() {
    const themes = [...new Set(state.allCards.map((card) => card.theme))].sort();
    const types = [...new Set(state.allCards.map((card) => card.type))].sort();
    themes.forEach((theme) => themeFilter.add(new Option(theme, theme)));
    types.forEach((type) => typeFilter.add(new Option(TYPE_LABELS[type] || type, type)));
  }

  function applyFilters(resetIndex = true) {
    const age = ageFilter.value;
    const theme = themeFilter.value;
    const type = typeFilter.value;
    state.visibleCards = state.allCards.filter((card) =>
      (age === "all" || card.age === age) &&
      (theme === "all" || card.theme === theme) &&
      (type === "all" || card.type === type)
    );
    if (resetIndex) state.currentIndex = 0;
    if (state.currentIndex >= state.visibleCards.length) state.currentIndex = 0;
    state.flipped = false;
    resultCount.textContent = `目前 ${state.visibleCards.length} 張卡片`;
    renderCard();
  }

  function renderCard() {
    if (!state.visibleCards.length) {
      cardArea.innerHTML = '<div class="empty-card"><div><strong>這組篩選目前沒有卡片</strong><br>請換一個年齡、主題或玩法。</div></div>';
      flipButton.disabled = true;
      previousButton.disabled = true;
      nextButton.disabled = true;
      return;
    }
    flipButton.disabled = false;
    previousButton.disabled = false;
    nextButton.disabled = false;
    const card = state.visibleCards[state.currentIndex];
    const isDone = state.completed.has(card.id);
    const answer = state.flipped ? `
      <div class="answer-panel">
        <strong>家長小提示</strong>
        <p class="answer-text">${escapeHtml(card.answer_zh)}</p>
        <p class="answer-english">${escapeHtml(card.answer_en)}</p>
        <p class="tip">${escapeHtml(card.parent_tip)}</p>
      </div>` : "";
    cardArea.innerHTML = `
      <article class="learning-card" aria-label="${escapeHtml(card.prompt_zh)}">
        <div class="card-top">
          <div>
            <span class="tag">${escapeHtml(card.theme)}</span>
            <span class="tag blue">${escapeHtml(card.age)} 歲</span>
          </div>
          <span class="card-number">${state.currentIndex + 1} / ${state.visibleCards.length}</span>
        </div>
        <p class="question-label">${escapeHtml(TYPE_LABELS[card.type] || card.type)}</p>
        <h2 class="question">${escapeHtml(card.prompt_zh)}</h2>
        <p class="english-line" lang="en">${escapeHtml(card.prompt_en)}</p>
        ${answer}
        <div class="card-bottom">
          <span class="type-note">和孩子一起看、說、做，都可以。</span>
          <button class="done-button ${isDone ? "is-done" : ""}" id="doneButton" type="button">
            ${isDone ? "✓ 已完成" : "標記完成"}
          </button>
        </div>
      </article>`;
    flipButton.textContent = state.flipped ? "收起答案" : "看答案與玩法";
    flipButton.classList.toggle("is-flipped", state.flipped);
    $("#doneButton").addEventListener("click", toggleCompleted);
  }

  function escapeHtml(value) {
    return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
  }

  function toggleCompleted() {
    const card = state.visibleCards[state.currentIndex];
    if (state.completed.has(card.id)) {
      state.completed.delete(card.id);
      showToast("已取消完成記號");
    } else {
      state.completed.add(card.id);
      showToast("完成！可以繼續探索下一張");
    }
    saveCompleted();
    renderCard();
  }

  function move(step) {
    if (!state.visibleCards.length) return;
    if (step > 0 && state.randomNext) return randomCard();
    state.currentIndex = (state.currentIndex + step + state.visibleCards.length) % state.visibleCards.length;
    state.flipped = false;
    renderCard();
    cardArea.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function randomCard() {
    if (!state.visibleCards.length) return;
    if (state.visibleCards.length === 1) return showToast("這組篩選只有一張卡");
    let nextIndex = state.currentIndex;
    while (nextIndex === state.currentIndex) nextIndex = Math.floor(Math.random() * state.visibleCards.length);
    state.currentIndex = nextIndex;
    state.flipped = false;
    renderCard();
  }

  async function init() {
    try {
      const response = await fetch("data/cards.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`資料載入失敗（HTTP ${response.status}）。`);
      state.allCards = validateCards(await response.json());
      populateFilters();
      updateProgress();
      applyFilters();
    } catch (error) {
      cardArea.innerHTML = `<div class="error-card"><div><strong>卡片資料目前載入不了</strong><br>${escapeHtml(error.message)}<br><small>請用本機 HTTP server 開啟，詳見 README。</small></div></div>`;
      resultCount.textContent = "資料載入失敗";
      console.error(error);
    }
  }

  [ageFilter, themeFilter, typeFilter].forEach((element) => element.addEventListener("change", () => applyFilters()));
  flipButton.addEventListener("click", () => { state.flipped = !state.flipped; renderCard(); });
  previousButton.addEventListener("click", () => move(-1));
  nextButton.addEventListener("click", () => move(1));
  randomNextToggle.addEventListener("change", () => {
    state.randomNext = randomNextToggle.checked;
    localStorage.setItem("curious-kids-random-next", String(state.randomNext));
    updateNextMode();
    showToast(state.randomNext ? "已開啟隨機下一張" : "已恢復依序下一張");
  });
  randomButton.addEventListener("click", randomCard);
  clearButton.addEventListener("click", () => {
    if (!state.completed.size) return showToast("目前沒有完成記號");
    state.completed.clear();
    saveCompleted();
    renderCard();
    showToast("已清除所有完成記號");
  });

  updateNextMode();
  init();
})();
