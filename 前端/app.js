/**
 * app.js — 動態讀取 78 張 tarotData.json 之流程控制
 * 流程：問題輸入 → 3 秒靜心儀式 → 真洗牌與正逆位 → 真三疊切牌 → 78 張自選 3 張 → 動態填入畫面三
 */

document.addEventListener("DOMContentLoaded", async () => {
  const sectionInput = document.getElementById("section-input");
  const sectionDraw = document.getElementById("section-draw");
  const sectionResult = document.getElementById("section-result");

  const btnStart = document.getElementById("btn-start");
  const btnShuffle = document.getElementById("btn-shuffle");
  const deckStack = document.getElementById("deck-stack");
  const cutPiles = document.getElementById("cut-piles");
  const btnResetDeck = document.getElementById("btn-reset-deck");
  const btnReveal = document.getElementById("btn-reveal");
  const btnRestart = document.getElementById("btn-restart");
  const btnHome = document.getElementById("btn-home");

  const questionInput = document.getElementById("question-input");
  const displayQuestion = document.getElementById("display-question");
  const resultQuestion = document.getElementById("result-question");
  const resultCategory = document.getElementById("result-category");

  const spreadTrack = document.getElementById("spread-track");
  const selectedCountEl = document.getElementById("selected-count");
  const slotLabels = ["過去", "現在", "未來"];

  let allCards = [];        // 原始 78 張牌庫
  let currentDeck = [];     // 洗牌＋切牌後的 78 張牌陣列（含正逆位）
  let selectedIndices = []; // 使用者點選的 3 個牌位編號（0 ~ 77）

  // =========================================================
  // 1. 載入 78 張 tarotData.json
  // =========================================================
  try {
    const res = await fetch("tarotData.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allCards = await res.json();
  } catch (err) {
    console.error("無法讀取 tarotData.json：", err);
    alert(
      "讀取 tarotData.json 失敗！\n請確認 tarotData.json 與 index.html 在同一層資料夾，並透過本機伺服器（Live Server 或 python3 -m http.server）開啟網頁。"
    );
    return;
  }

  // Fisher-Yates 洗牌演算法 + 隨機分配正逆位（50% 機率逆位）
  function shuffleDeck(sourceCards) {
    const deck = sourceCards.map((card) => ({
      ...card,
      isReversed: Math.random() < 0.5,
    }));

    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  // 三疊切牌：將牌組平均分成左/中/右三疊，依使用者點選順序重新疊合
  function cutDeckByPile(pileIndex) {
    const size = Math.floor(currentDeck.length / 3);
    const p0 = currentDeck.slice(0, size);
    const p1 = currentDeck.slice(size, size * 2);
    const p2 = currentDeck.slice(size * 2);

    if (pileIndex === 0) currentDeck = [...p0, ...p2, ...p1];
    else if (pileIndex === 1) currentDeck = [...p1, ...p0, ...p2];
    else currentDeck = [...p2, ...p1, ...p0];
  }

  // 切換三大畫面
  function showSection(target) {
    [sectionInput, sectionDraw, sectionResult].forEach((sec) =>
      sec.classList.add("hidden")
    );
    target.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 更新 78 張牌選中狀態與進度槽位
  function updateSelectionUI() {
    selectedCountEl.textContent = String(selectedIndices.length);
    btnReveal.disabled = selectedIndices.length !== 3;

    spreadTrack.querySelectorAll(".spread-card").forEach((card) => {
      const idx = card.dataset.index;
      const order = selectedIndices.indexOf(idx);
      const inner = card.querySelector(".spread-card-inner");

      if (order !== -1) {
        card.classList.add("is-selected");
        if (inner) inner.setAttribute("data-order", String(order + 1));
      } else {
        card.classList.remove("is-selected");
        if (inner) inner.removeAttribute("data-order");
      }
    });

    document.querySelectorAll(".picked-slot").forEach((slot, i) => {
      if (selectedIndices[i] !== undefined) {
        slot.classList.add("is-filled");
        slot.textContent = `✦ ${i + 1}. ${slotLabels[i]}（已選）`;
      } else {
        slot.classList.remove("is-filled");
        slot.textContent = `${i + 1}. ${slotLabels[i]}`;
      }
    });
  }

  // =========================================================
  // 2. 動態將使用者抽到的 3 張牌填入畫面三
  // =========================================================
  function renderDrawnCards(drawnCards) {
    const summaryEl = document.getElementById("reading-summary");
    const adviceEl = document.getElementById("reading-advice");
    const detailLines = [];

    drawnCards.forEach((card, i) => {
      const cardBox = document.getElementById(`result-card-${i}`);
      const imgEl = document.getElementById(`card-img-${i}`);
      const nameEl = document.getElementById(`card-name-${i}`);
      const badgeEl = document.getElementById(`card-orientation-${i}`);
      const keywordsEl = document.getElementById(`card-keywords-${i}`);

      const info = card.isReversed ? card.reversed : card.upright;

      if (imgEl) {
        imgEl.src = card.image;
        imgEl.alt = `${card.nameZh} ${card.nameEn}`;
      }

      if (cardBox) {
        cardBox.classList.toggle("is-reversed", card.isReversed);
      }

      if (nameEl) {
        nameEl.textContent = `${card.nameZh} ${card.nameEn}`;
      }

      if (badgeEl) {
        badgeEl.textContent = card.isReversed ? "逆位" : "正位";
        badgeEl.classList.remove("upright", "reversed");
        badgeEl.classList.add(card.isReversed ? "reversed" : "upright");
      }

      if (keywordsEl) {
        keywordsEl.textContent = info.keywords.join("・");
      }

      detailLines.push(
        `【${slotLabels[i]}｜${card.nameZh}（${card.isReversed ? "逆位" : "正位"}）】\n${info.meaning}`
      );
    });

    if (summaryEl) {
      summaryEl.textContent = `你抽出的時間流牌陣依序為「${drawnCards[0].nameZh}」、「${drawnCards[1].nameZh}」與「${drawnCards[2].nameZh}」，請點擊上方牌卡逐一翻開檢視牌面能量。`;
    }
    if (adviceEl) {
      adviceEl.textContent = detailLines.join("\n\n");
    }
  }

  // =========================================================
  // 3. 綁定完整流程事件
  // =========================================================

  // 按「開始洗牌與抽牌」→ 先播放 3 秒靜心默念儀式，再進入疊牌牌桌
  btnStart.addEventListener("click", () => {
    const q = questionInput.value.trim() || "我近期的運勢指引是什麼？";
    const activeCat = document.querySelector(".category-btn.is-active");
    const catText = activeCat
      ? activeCat.textContent.replace(/^[^\u4e00-\u9fa5]+/, "").trim()
      : "綜合運勢";

    displayQuestion.textContent = q;
    resultQuestion.textContent = q;
    resultCategory.textContent = catText;

    const enterDrawStage = () => {
      currentDeck = shuffleDeck(allCards);
      selectedIndices = [];
      updateSelectionUI();
      showSection(sectionDraw);

      if (window.TarotAnimations) {
        window.TarotAnimations.initDeckRitual();
      }
    };

    if (window.TarotAnimations && window.TarotAnimations.playMeditation) {
      window.TarotAnimations.playMeditation(q, enterDrawStage);
    } else {
      enterDrawStage();
    }
  });

  // 每次點擊洗牌都真正打亂 78 張陣列
  const handleShuffleData = () => {
    currentDeck = shuffleDeck(allCards);
  };
  if (btnShuffle) btnShuffle.addEventListener("click", handleShuffleData);
  if (deckStack) deckStack.addEventListener("click", handleShuffleData);

  // 點擊左/中/右三疊之一時，真正切牌重組陣列
  if (cutPiles) {
    cutPiles.addEventListener("click", (e) => {
      const pile = e.target.closest(".cut-pile");
      if (pile) {
        cutDeckByPile(Number(pile.dataset.pile));
      }
    });
  }

  // 從 78 張攤開的牌中點選 3 張
  spreadTrack.addEventListener("click", (e) => {
    if (window.TarotAnimations && window.TarotAnimations.isDraggingSpread()) return;

    const card = e.target.closest(".spread-card");
    if (!card) return;

    const idx = card.dataset.index;
    if (selectedIndices.includes(idx)) {
      selectedIndices = selectedIndices.filter((item) => item !== idx);
    } else {
      if (selectedIndices.length >= 3) return;
      selectedIndices.push(idx);
    }

    updateSelectionUI();
  });

  // 重新洗牌
  btnResetDeck.addEventListener("click", () => {
    currentDeck = shuffleDeck(allCards);
    selectedIndices = [];
    updateSelectionUI();
    if (window.TarotAnimations) {
      window.TarotAnimations.initDeckRitual();
    }
  });

  // 選滿 3 張 → 取出使用者真正抽中的 3 張牌並渲染到畫面三
  btnReveal.addEventListener("click", () => {
    if (window.TarotAnimations) {
      window.TarotAnimations.resetResultCards();
    }

    const drawnCards = selectedIndices.map((idx) => currentDeck[Number(idx)]);
    renderDrawnCards(drawnCards);
    showSection(sectionResult);
  });

  // 再占卜一次 / 回首頁
  const goHome = (e) => {
    e.preventDefault();
    selectedIndices = [];
    updateSelectionUI();
    if (window.TarotAnimations) {
      window.TarotAnimations.resetResultCards();
    }
    showSection(sectionInput);
  };

  btnRestart.addEventListener("click", goHome);
  btnHome.addEventListener("click", goHome);
});