/**
 * app.js — 動態讀取 78 張塔羅牌並控制占卜流程
 * 流程：輸入問題 → 靜心 → 洗牌 → 切牌 → 選三張牌 → 翻牌與解讀
 */

document.addEventListener("DOMContentLoaded", async () => {
  const sectionInput = document.getElementById("section-input");
  const sectionDraw = document.getElementById("section-draw");
  const sectionResult = document.getElementById("section-result");
  const readingLoading = document.getElementById("ai-loading");
  const interpretationContent = document.getElementById("interpretation-content");

  const btnStart = document.getElementById("btn-start");
  const btnShuffle = document.getElementById("btn-shuffle");
  const deckStack = document.getElementById("deck-stack");
  const cutPiles = document.getElementById("cut-piles");
  const btnResetDeck = document.getElementById("btn-reset-deck");
  const btnFlipAll = document.getElementById("btn-flip-all");
  const btnReveal = document.getElementById("btn-reveal");
  const btnCopyResult = document.getElementById("btn-copy-result");
  const btnRestart = document.getElementById("btn-restart");
  const btnHome = document.getElementById("btn-home");

  const questionInput = document.getElementById("question-input");
  const displayQuestion = document.getElementById("display-question");
  const resultQuestion = document.getElementById("result-question");
  const resultCategory = document.getElementById("result-category");

  const spreadTrack = document.getElementById("spread-track");
  const selectedCountEl = document.getElementById("selected-count");
  const summaryEl = document.getElementById("reading-summary");
  const adviceEl = document.getElementById("reading-advice");
  const slotLabels = ["過去", "現在", "未來"];

  let allCards = [];
  let currentDeck = [];
  let selectedIndices = [];
  let deckSpreadReady = false;
  let pendingCards = null;
  let activeReading = null;
  let readingCategory = "general";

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

  // 用 Fisher–Yates 洗牌，每張牌獨立判定正逆位。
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

  // 將牌組分成三疊，把使用者選到的那疊放在最前面。
  function cutDeckByPile(pileIndex) {
    const size = Math.floor(currentDeck.length / 3);
    const p0 = currentDeck.slice(0, size);
    const p1 = currentDeck.slice(size, size * 2);
    const p2 = currentDeck.slice(size * 2);

    if (pileIndex === 0) currentDeck = [...p0, ...p2, ...p1];
    else if (pileIndex === 1) currentDeck = [...p1, ...p0, ...p2];
    else currentDeck = [...p2, ...p1, ...p0];
  }

  function showSection(target) {
    [sectionInput, sectionDraw, sectionResult].forEach((section) => {
      section.classList.add("hidden");
    });
    target.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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

  function renderDrawnCards(drawnCards) {
    const detailLines = [];

    drawnCards.forEach((card, i) => {
      const cardBox = document.getElementById(`result-card-${i}`);
      const imgEl = document.getElementById(`card-img-${i}`);
      const nameEl = document.getElementById(`card-name-${i}`);
      const badgeEl = document.getElementById(`card-orientation-${i}`);
      const keywordsEl = document.getElementById(`card-keywords-${i}`);

      const info = card.isReversed ? card.reversed : card.upright;

      if (imgEl) {
        imgEl.classList.remove("hidden");
        imgEl.onerror = () => imgEl.classList.add("hidden");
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
      summaryEl.textContent = `你抽出的時間流牌陣依序為「${drawnCards[0].nameZh}」、「${drawnCards[1].nameZh}」與「${drawnCards[2].nameZh}」。`;
    }
    if (adviceEl) {
      adviceEl.textContent = detailLines.join("\n\n");
    }
  }

  function renderReadingAdvice(advice, cards) {
    const sections = advice.trim().split(/\n\s*\n/);
    const create = (tag, className, text) => {
      const element = document.createElement(tag);
      element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };

    const grid = create("div", "reading-spread");
    const phases = ["過去根源", "現在狀態", "未來方向"];

    cards.forEach((card, index) => {
      const info = card.isReversed ? card.reversed : card.upright;
      const panel = create("article", "reading-card");
      const header = create("div", "reading-card-meta");
      header.append(
        create("span", "reading-phase", phases[index]),
        create("span", `reading-orientation ${card.isReversed ? "is-reversed" : ""}`,
          card.isReversed ? "逆位" : "正位")
      );

      const tags = create("div", "reading-keywords");
      info.keywords.slice(0, 2).forEach((keyword) => {
        tags.append(create("span", "reading-keyword", keyword));
      });
      panel.append(header, create("h5", "reading-card-name", card.nameZh), tags,
        create("p", "reading-card-meaning", info.meaning));

      const section = sections[index];
      if (section?.startsWith("【") && section.split("\n")[0].includes(card.nameZh)) {
        const reflection = section.split("\n").slice(1).filter((line) =>
          !line.startsWith("關鍵字：") && line !== info.meaning
        ).join("\n").trim();
        sections[index] = "";
        if (reflection) {
          const details = create("details", "reading-reflection");
          details.append(create("summary", "", "延伸解讀"), create("p", "", reflection));
          panel.append(details);
        }
      }
      grid.append(panel);
    });

    adviceEl.replaceChildren(grid);
    const actions = create("div", "reading-actions");
    sections.filter(Boolean).forEach((section) => {
      const match = /^【([^】]+)】\s*([\s\S]*)$/.exec(section);
      const panel = create("section", "reading-action");
      if (match) panel.append(create("h5", "", match[1]));
      panel.append(create("p", "", match ? match[2] : section));
      actions.append(panel);
    });
    if (actions.childElementCount) adviceEl.append(actions);
  }


  btnStart.addEventListener("click", () => {
    const q = questionInput.value.trim() || "我近期的運勢指引是什麼？";
    const activeCat = document.querySelector(".category-btn.is-active");
    readingCategory = activeCat?.dataset.category ?? "general";
    const catText = activeCat
      ? activeCat.textContent.replace(/^[^\u4e00-\u9fa5]+/, "").trim()
      : "綜合運勢";

    displayQuestion.textContent = q;
    resultQuestion.textContent = q;
    resultCategory.textContent = catText;

    const enterDrawStage = () => {
      deckSpreadReady = false;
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

  const handleShuffleData = () => {
    currentDeck = shuffleDeck(allCards);
  };
  if (btnShuffle) btnShuffle.addEventListener("click", handleShuffleData);
  if (deckStack) deckStack.addEventListener("click", handleShuffleData);

  if (cutPiles) {
    cutPiles.addEventListener("click", (e) => {
      const pile = e.target.closest(".cut-pile");
      if (pile) {
        cutDeckByPile(Number(pile.dataset.pile));
      }
    });
  }

  document.addEventListener("tarot:deckSpreadReady", () => {
    if (sectionDraw.classList.contains("hidden")) return;

    deckSpreadReady = true;
    updateSelectionUI();
  });

  spreadTrack.addEventListener("click", (e) => {
    if (!deckSpreadReady || sectionDraw.classList.contains("hidden")) return;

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

  btnResetDeck.addEventListener("click", () => {
    deckSpreadReady = false;
    currentDeck = shuffleDeck(allCards);
    selectedIndices = [];
    updateSelectionUI();

    if (window.TarotAnimations) {
      window.TarotAnimations.initDeckRitual();
    }
  });

  document.addEventListener("tarot:cardFlipped", () => {
    if (sectionResult.classList.contains("hidden")) return;

    const flippedCount = sectionResult.querySelectorAll("#result-cards .card.is-flipped").length;
    btnFlipAll.disabled = flippedCount >= slotLabels.length;
  });

  // animation.js 在三張牌全部翻開後發出這個事件。
  document.addEventListener("tarot:allCardsFlipped", async () => {
    if (sectionResult.classList.contains("hidden") || !pendingCards) return;

    const reading = {
      category: resultCategory.textContent,
      question: resultQuestion.textContent,
      cards: pendingCards,
      summary: summaryEl.textContent,
      advice: adviceEl.textContent,
    };

    pendingCards = null;
    activeReading = reading;
    readingLoading.classList.remove("hidden");

    try {
      const result = await window.TarotInterpreter.getReading({
        question: reading.question,
        category: readingCategory,
        cards: reading.cards,
      });
      reading.summary = result.summary;
      reading.advice = result.advice;
    } catch (error) {
      console.warn("無法產生進階解讀，改用基礎牌義。", error);
    }

    if (activeReading !== reading) return;

    activeReading = null;
    readingLoading.classList.add("hidden");
    summaryEl.textContent = reading.summary;
    renderReadingAdvice(reading.advice, reading.cards);
    interpretationContent.classList.remove("hidden");
    window.TarotHistory?.save(reading);
    btnCopyResult.disabled = false;
  });

  document.addEventListener("tarot:historySelected", (event) => {
    const record = event.detail;
    pendingCards = null;
    activeReading = null;
    readingLoading.classList.add("hidden");

    resultQuestion.textContent = record.question;
    resultCategory.textContent = record.category;

    window.TarotAnimations?.resetResultCards();
    renderDrawnCards(record.cards);
    summaryEl.textContent = record.summary;
    renderReadingAdvice(record.advice, record.cards);

    sectionResult.querySelectorAll("#result-cards .card").forEach((card) => {
      card.classList.add("is-flipped");
    });

    btnFlipAll.disabled = true;
    btnCopyResult.disabled = false;
    interpretationContent.classList.remove("hidden");
    showSection(sectionResult);
  });

  // 選滿三張後進入結果頁，解讀區等翻完牌再顯示。
  btnReveal.addEventListener("click", () => {
    if (selectedIndices.length !== slotLabels.length) return;

    if (window.TarotAnimations) {
      window.TarotAnimations.resetResultCards();
    }

    const drawnCards = selectedIndices.map((idx) => currentDeck[Number(idx)]);
    pendingCards = drawnCards;
    activeReading = null;
    readingLoading.classList.add("hidden");
    window.TarotHistory?.clearCurrentReading();
    btnFlipAll.disabled = false;
    btnCopyResult.disabled = true;
    renderDrawnCards(drawnCards);
    interpretationContent.classList.add("hidden");
    showSection(sectionResult);
  });

  const goHome = (e) => {
    e.preventDefault();
    pendingCards = null;
    activeReading = null;
    readingLoading.classList.add("hidden");
    window.TarotHistory?.clearCurrentReading();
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
