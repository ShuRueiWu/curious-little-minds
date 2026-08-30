(() => {
  "use strict";

  function readStorageObject(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch {
      return {};
    }
  }

  const state = {
    allCards: [],
    visibleCards: [],
    decks: [],
    currentDeckId: "",
    currentIndex: 0,
    flipped: false,
    randomNextByDeck: readStorageObject("curious-kids-random-next-by-deck"),
    completed: new Set(JSON.parse(localStorage.getItem("curious-kids-completed") || "[]"))
  };

  const $ = (selector) => document.querySelector(selector);
  const ageFilter = $("#ageFilter");
  const deckFilter = $("#deckFilter");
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
    doneCount.textContent = state.visibleCards.filter((card) => state.completed.has(card.id)).length;
    totalCount.textContent = state.visibleCards.length;
  }

  function updateNextMode() {
    const randomNext = state.randomNextByDeck[state.currentDeckId] === true;
    randomNextToggle.checked = randomNext;
    randomNextToggle.setAttribute("aria-checked", String(randomNext));
    randomNextStatus.textContent = randomNext ? "開" : "關";
    switchControl.classList.toggle("is-on", randomNext);
    nextButton.setAttribute("aria-label", randomNext ? "隨機下一張" : "下一張");
    nextButton.title = randomNext ? "隨機下一張" : "下一張";
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function validateDeckCards(cards, deck) {
    if (!Array.isArray(cards) || cards.length !== deck.count) {
      throw new Error(`${deck.name} 應有 ${deck.count} 張，目前是 ${Array.isArray(cards) ? cards.length : 0} 張。`);
    }
    const required = ["id", "age", "deck_id", "deck_order", "theme", "type", "prompt_zh", "prompt_en", "answer_zh", "answer_en", "parent_tip", "illustration"];
    cards.forEach((card, index) => {
      required.forEach((key) => {
        const valid = key === "deck_order" ? Number.isInteger(card[key]) : typeof card[key] === "string" && card[key].trim();
        if (!valid) throw new Error(`${deck.name} 第 ${index + 1} 張卡缺少 ${key}。`);
      });
      if (card.deck_id !== deck.id || card.age !== deck.age) throw new Error(`${deck.name} 第 ${index + 1} 張卡的牌組或年齡不一致。`);
    });
    return cards;
  }

  function validateManifest(manifest) {
    if (!manifest || !Array.isArray(manifest.decks) || manifest.decks.length !== 6 || manifest.deckSize !== 200) {
      throw new Error("牌組目錄應包含 6 個牌組，每組 200 張。");
    }
    const ids = new Set();
    manifest.decks.forEach((deck) => {
      if (!deck.id || ids.has(deck.id) || !deck.file || deck.count !== 200 || !["3-4", "4-5"].includes(deck.age)) {
        throw new Error("牌組目錄格式不正確。");
      }
      ids.add(deck.id);
    });
    return manifest;
  }

  function populateDeckOptions(preferredId = "") {
    const age = ageFilter.value;
    const decks = state.decks.filter((deck) => deck.age === age);
    deckFilter.innerHTML = "";
    decks.forEach((deck) => deckFilter.add(new Option(`${deck.name}（${deck.count} 張）`, deck.id)));
    const hasPreferred = decks.some((deck) => deck.id === preferredId);
    deckFilter.value = hasPreferred ? preferredId : decks[0]?.id || "";
  }

  function populateFilters() {
    const themes = [...new Set(state.allCards.map((card) => card.theme))].sort();
    const types = [...new Set(state.allCards.map((card) => card.type))].sort();
    themes.forEach((theme) => themeFilter.add(new Option(theme, theme)));
    types.forEach((type) => typeFilter.add(new Option(TYPE_LABELS[type] || type, type)));
  }

  function applyFilters(resetIndex = true) {
    const age = ageFilter.value;
    const deckId = deckFilter.value;
    const theme = themeFilter.value;
    const type = typeFilter.value;
    state.visibleCards = state.allCards.filter((card) =>
      card.age === age &&
      card.deck_id === deckId &&
      (theme === "all" || card.theme === theme) &&
      (type === "all" || card.type === type)
    );
    state.currentDeckId = deckId;
    if (resetIndex) state.currentIndex = 0;
    if (state.currentIndex >= state.visibleCards.length) state.currentIndex = 0;
    state.flipped = false;
    const deck = state.decks.find((item) => item.id === deckId);
    resultCount.textContent = `${deck?.name || "目前牌組"}・${state.visibleCards.length} 張卡片`;
    updateProgress();
    updateNextMode();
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
    if (step > 0 && state.randomNextByDeck[state.currentDeckId] === true) return randomCard();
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
      const manifestResponse = await fetch("data/decks.json", { cache: "no-store" });
      if (!manifestResponse.ok) throw new Error(`牌組目錄載入失敗（HTTP ${manifestResponse.status}）。`);
      const manifest = validateManifest(await manifestResponse.json());
      state.decks = manifest.decks;
      const deckCards = await Promise.all(state.decks.map(async (deck) => {
        const response = await fetch(`data/${deck.file}`, { cache: "no-store" });
        if (!response.ok) throw new Error(`${deck.name} 載入失敗（HTTP ${response.status}）。`);
        return validateDeckCards(await response.json(), deck);
      }));
      state.allCards = deckCards.flat();
      populateDeckOptions();
      populateFilters();
      updateProgress();
      applyFilters();
    } catch (error) {
      cardArea.innerHTML = `<div class="error-card"><div><strong>卡片資料目前載入不了</strong><br>${escapeHtml(error.message)}<br><small>請用本機 HTTP server 開啟，詳見 README。</small></div></div>`;
      resultCount.textContent = "資料載入失敗";
      console.error(error);
    }
  }

  ageFilter.addEventListener("change", () => {
    populateDeckOptions();
    applyFilters();
  });
  [deckFilter, themeFilter, typeFilter].forEach((element) => element.addEventListener("change", () => applyFilters()));
  flipButton.addEventListener("click", () => { state.flipped = !state.flipped; renderCard(); });
  previousButton.addEventListener("click", () => move(-1));
  nextButton.addEventListener("click", () => move(1));
  randomNextToggle.addEventListener("change", () => {
    state.randomNextByDeck[state.currentDeckId] = randomNextToggle.checked;
    localStorage.setItem("curious-kids-random-next-by-deck", JSON.stringify(state.randomNextByDeck));
    updateNextMode();
    showToast(randomNextToggle.checked ? "已開啟本牌組的隨機下一張" : "已恢復本牌組的依序下一張");
  });
  randomButton.addEventListener("click", randomCard);
  clearButton.addEventListener("click", () => {
    if (!state.completed.size) return showToast("目前沒有完成記號");
    state.completed.clear();
    saveCompleted();
    renderCard();
    showToast("已清除所有完成記號");
  });

  init();
})();
