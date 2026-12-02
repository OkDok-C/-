/**
 * animation.js — 成員 A（前端視覺與互動動畫組）
 * 功能：
 * 1. 三秒靜心默念儀式倒數動畫
 * 2. 疊牌 → 洗牌 → 三疊切牌 → 78 張弧形攤牌與左右拖曳
 * 3. 結果區 3D 翻牌與一鍵全開效果
 * 4. 問題字數計算、主題分類切換、歷史紀錄側邊欄開關
 */

(function () {
    "use strict";
  
    const TOTAL_CARDS = 78; // 完整 78 張塔羅牌
    let isAnimating = false;
    let isDraggingSpread = false;
  
    // 建立單張牌背 HTML（無圖檔時會自動隱藏 <img>，顯示純 CSS 金線牌背）
    function createCardBackMarkup() {
      return `
        <div class="tarot-back-design">
          <img src="images/card-back.png" alt="塔羅牌背" onerror="this.style.display='none'" />
        </div>
      `;
    }
  
    // =========================================================
    // 1. 靜心三秒儀式倒數動畫
    // =========================================================
    function playMeditation(questionText, onComplete) {
      const overlay = document.getElementById("meditation-overlay");
      const countdownEl = document.getElementById("meditation-countdown");
      const questionEl = document.getElementById("meditation-question-text");
      const skipBtn = document.getElementById("btn-skip-meditation");
  
      if (!overlay) {
        if (typeof onComplete === "function") onComplete();
        return;
      }
  
      let remaining = 3;
      let finished = false;
      let timerId = null;
  
      if (questionEl) {
        questionEl.textContent = questionText || "我近期的運勢指引是什麼？";
      }
      if (countdownEl) {
        countdownEl.textContent = String(remaining);
      }
  
      overlay.classList.remove("hidden", "is-fading-out");
  
      const finish = () => {
        if (finished) return;
        finished = true;
        if (timerId) clearInterval(timerId);
        if (skipBtn) skipBtn.removeEventListener("click", finish);
  
        overlay.classList.add("is-fading-out");
        setTimeout(() => {
          overlay.classList.add("hidden");
          overlay.classList.remove("is-fading-out");
          if (typeof onComplete === "function") onComplete();
        }, 450);
      };
  
      if (skipBtn) skipBtn.addEventListener("click", finish);
  
      timerId = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          if (countdownEl) countdownEl.textContent = String(remaining);
        } else {
          if (countdownEl) countdownEl.textContent = "✦";
          clearInterval(timerId);
          setTimeout(finish, 350);
        }
      }, 1000);
    }
  
    // =========================================================
    // 2. 初始化一疊牌狀態（進入畫面二或按重新洗牌時呼叫）
    // =========================================================
    function initDeckRitual() {
      isAnimating = false;
  
      const ritualTable = document.getElementById("ritual-table");
      const deckStack = document.getElementById("deck-stack");
      const cutPiles = document.getElementById("cut-piles");
      const spreadViewport = document.getElementById("spread-viewport");
      const pickedSlots = document.getElementById("picked-slots");
  
      const titleEl = document.getElementById("ritual-title");
      const subtitleEl = document.getElementById("ritual-subtitle");
  
      const btnShuffle = document.getElementById("btn-shuffle");
      const btnCut = document.getElementById("btn-cut");
      const btnResetDeck = document.getElementById("btn-reset-deck");
      const btnReveal = document.getElementById("btn-reveal");
  
      if (!deckStack) return;
  
      // 還原為「一疊牌」畫面
      ritualTable.classList.remove("hidden");
      deckStack.classList.remove("hidden");
      cutPiles.classList.add("hidden");
      spreadViewport.classList.add("hidden");
      pickedSlots.classList.add("hidden");
  
      btnShuffle.classList.remove("hidden");
      btnShuffle.disabled = false;
      btnShuffle.textContent = "✦ 開始洗牌";
  
      btnCut.classList.remove("hidden");
      btnCut.disabled = true; // 至少洗牌一次後解鎖切牌
  
      btnResetDeck.classList.add("hidden");
      btnReveal.classList.add("hidden");
      btnReveal.disabled = true;
  
      titleEl.textContent = "靜心默念問題，點擊開始洗牌";
      subtitleEl.textContent = "步驟 1 / 3：點擊洗牌整理牌組能量（可重複洗牌）";
  
      // 建立 12 層視覺牌背疊出 78 張牌的厚度感
      deckStack.innerHTML = "";
      for (let i = 0; i < 12; i++) {
        const card = document.createElement("div");
        card.className = "stack-card";
        card.innerHTML = createCardBackMarkup();
        card.style.transform = `translate(${-i * 0.7}px, ${-i * 0.9}px)`;
        deckStack.appendChild(card);
      }
    }
  
    // =========================================================
    // 3. 洗牌交錯動畫（左右分牌 → 交錯收合）
    // =========================================================
    function playShuffle() {
      if (isAnimating) return;
      isAnimating = true;
  
      const stackCards = document.querySelectorAll("#deck-stack .stack-card");
      const btnShuffle = document.getElementById("btn-shuffle");
      const btnCut = document.getElementById("btn-cut");
      const titleEl = document.getElementById("ritual-title");
      const subtitleEl = document.getElementById("ritual-subtitle");
  
      btnShuffle.disabled = true;
      btnCut.disabled = true;
      titleEl.textContent = "正在洗牌，感受你的直覺...";
  
      const animations = [];
  
      stackCards.forEach((card, i) => {
        const isLeft = i % 2 === 0;
        const offsetX = isLeft ? -85 - (i % 3) * 10 : 85 + (i % 3) * 10;
        const rot = isLeft ? -10 : 10;
        const baseTransform = `translate(${-i * 0.7}px, ${-i * 0.9}px)`;
  
        const anim = card.animate(
          [
            { transform: baseTransform },
            { transform: `translate(${offsetX}px, ${-10 - i}px) rotate(${rot}deg)` },
            { transform: `translate(${offsetX * 0.15}px, ${-i * 1.1}px) rotate(0deg)` },
            { transform: `translate(${-offsetX * 0.85}px, ${-8 - i}px) rotate(${-rot * 0.8}deg)` },
            { transform: baseTransform },
          ],
          {
            duration: 1050,
            delay: i * 28,
            easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
          }
        );
        animations.push(anim.finished);
      });
  
      Promise.all(animations).then(() => {
        isAnimating = false;
        btnShuffle.disabled = false;
        btnShuffle.textContent = "✦ 再洗一次";
        btnCut.disabled = false;
        titleEl.textContent = "洗牌完成，可以再洗一次或進行切牌";
        subtitleEl.textContent = "步驟 2 / 3：點擊「進行切牌」將牌組分為三疊";
      });
    }
  
    // =========================================================
    // 4. 切牌動畫（分成三疊 → 點選一疊合併 → 自動展開 78 張）
    // =========================================================
    function startCut() {
      if (isAnimating) return;
      isAnimating = true;
  
      const deckStack = document.getElementById("deck-stack");
      const cutPiles = document.getElementById("cut-piles");
      const piles = cutPiles.querySelectorAll(".cut-pile");
      const btnShuffle = document.getElementById("btn-shuffle");
      const btnCut = document.getElementById("btn-cut");
      const titleEl = document.getElementById("ritual-title");
      const subtitleEl = document.getElementById("ritual-subtitle");
  
      btnShuffle.disabled = true;
      btnCut.disabled = true;
  
      deckStack.classList.add("hidden");
      cutPiles.classList.remove("hidden");
  
      titleEl.textContent = "請憑直覺點擊其中一疊完成切牌";
      subtitleEl.textContent = "步驟 2 / 3：切牌後將為你攤開全部 78 張塔羅牌";
  
      const startOffsets = [140, 0, -140];
      const anims = [];
  
      piles.forEach((pile, idx) => {
        const design = pile.querySelector(".tarot-back-design");
        if (design && !design.querySelector("img")) {
          design.innerHTML = `<img src="images/card-back.png" alt="塔羅牌背" onerror="this.style.display='none'" />`;
        }
  
        const anim = pile.animate(
          [
            { transform: `translateX(${startOffsets[idx]}px) scale(0.95)`, opacity: 0.6 },
            { transform: "translateX(0) scale(1)", opacity: 1 },
          ],
          {
            duration: 480,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          }
        );
        anims.push(anim.finished);
      });
  
      Promise.all(anims).then(() => {
        isAnimating = false;
      });
    }
  
    function completeCut(chosenPileIndex) {
      if (isAnimating) return;
      isAnimating = true;
  
      const cutPiles = document.getElementById("cut-piles");
      const piles = cutPiles.querySelectorAll(".cut-pile");
      const titleEl = document.getElementById("ritual-title");
  
      titleEl.textContent = "切牌完成，正在為你展開 78 張牌陣...";
  
      const mergeOffsets = [150, 0, -150];
      const anims = [];
  
      piles.forEach((pile, idx) => {
        const isChosen = idx === chosenPileIndex;
        pile.style.zIndex = isChosen ? "5" : "1";
  
        const anim = pile.animate(
          [
            { transform: "translate(0, 0) scale(1)", opacity: 1 },
            {
              transform: isChosen
                ? `translate(${mergeOffsets[idx]}px, -28px) scale(1.06)`
                : `translate(${mergeOffsets[idx]}px, 6px) scale(0.96)`,
              opacity: 1,
              offset: 0.55,
            },
            {
              transform: `translate(${mergeOffsets[idx]}px, 0) scale(1)`,
              opacity: 0,
            },
          ],
          {
            duration: 650,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
          }
        );
        anims.push(anim.finished);
      });
  
      Promise.all(anims).then(() => {
        isAnimating = false;
        spread78Cards();
      });
    }
  
    // =========================================================
    // 5. 78 張牌弧形扇狀展開（從中央一次滑開）
    // =========================================================
    function spread78Cards() {
      const ritualTable = document.getElementById("ritual-table");
      const spreadViewport = document.getElementById("spread-viewport");
      const spreadTrack = document.getElementById("spread-track");
      const pickedSlots = document.getElementById("picked-slots");
  
      const btnShuffle = document.getElementById("btn-shuffle");
      const btnCut = document.getElementById("btn-cut");
      const btnResetDeck = document.getElementById("btn-reset-deck");
      const btnReveal = document.getElementById("btn-reveal");
  
      const titleEl = document.getElementById("ritual-title");
      const subtitleEl = document.getElementById("ritual-subtitle");
  
      ritualTable.classList.add("hidden");
      spreadViewport.classList.remove("hidden");
      pickedSlots.classList.remove("hidden");
  
      btnShuffle.classList.add("hidden");
      btnCut.classList.add("hidden");
      btnResetDeck.classList.remove("hidden");
      btnReveal.classList.remove("hidden");
      btnReveal.disabled = true;
  
      titleEl.textContent = "請從 78 張牌中憑直覺選出 3 張";
      subtitleEl.textContent = "步驟 3 / 3：依序代表「過去」、「現在」、「未來」";
  
      spreadTrack.innerHTML = "";
      const trackWidth = 1360;
      const cardWidth = 88;
      const centerLeft = (trackWidth - cardWidth) / 2;
      const usableSpan = trackWidth - cardWidth;
  
      const fragment = document.createDocumentFragment();
      const cardElements = [];
  
      for (let i = 0; i < TOTAL_CARDS; i++) {
        const card = document.createElement("div");
        card.className = "spread-card";
        card.dataset.index = String(i);
        card.style.left = `${centerLeft}px`;
        card.style.top = "18px";
        card.style.zIndex = String(i + 1);
        card.style.transform = "rotate(0deg)";
  
        card.innerHTML = `<div class="spread-card-inner">${createCardBackMarkup()}</div>`;
        fragment.appendChild(card);
        cardElements.push(card);
      }
  
      spreadTrack.appendChild(fragment);
  
      // 捲軸預設對準正中央
      spreadViewport.scrollLeft =
        (spreadViewport.scrollWidth - spreadViewport.clientWidth) / 2;
  
      // 觸發 78 張牌依序扇形攤開動畫
      requestAnimationFrame(() => {
        cardElements.forEach((card, i) => {
          const progress = i / (TOTAL_CARDS - 1);
          const t = progress * 2 - 1;
          const targetLeft = progress * usableSpan;
          const targetTop = t * t * 48;
          const targetAngle = t * 18;
  
          card.style.transitionDelay = `${Math.abs(i - 39) * 8}ms`;
          card.style.left = `${targetLeft}px`;
          card.style.top = `${targetTop}px`;
          card.style.transform = `rotate(${targetAngle}deg)`;
        });
      });
  
      document.dispatchEvent(new CustomEvent("tarot:deckSpreadReady"));
    }
  
    // 滑鼠按住左右拖曳瀏覽 78 張牌
    function initSpreadDragScroll() {
      const viewport = document.getElementById("spread-viewport");
      if (!viewport) return;
  
      let isPointerDown = false;
      let startX = 0;
      let startScrollLeft = 0;
  
      viewport.addEventListener("mousedown", (e) => {
        isPointerDown = true;
        isDraggingSpread = false;
        startX = e.pageX - viewport.offsetLeft;
        startScrollLeft = viewport.scrollLeft;
        viewport.classList.add("is-dragging");
      });
  
      window.addEventListener("mouseup", () => {
        isPointerDown = false;
        viewport.classList.remove("is-dragging");
        setTimeout(() => {
          isDraggingSpread = false;
        }, 20);
      });
  
      viewport.addEventListener("mousemove", (e) => {
        if (!isPointerDown) return;
        const x = e.pageX - viewport.offsetLeft;
        const walk = x - startX;
        if (Math.abs(walk) > 6) {
          isDraggingSpread = true;
          e.preventDefault();
          viewport.scrollLeft = startScrollLeft - walk * 1.4;
        }
      });
    }
  
    // =========================================================
    // 6. 結果區 3D 翻牌與「一鍵全開」
    // =========================================================
    function flipSingleCard(cardEl) {
      if (!cardEl || cardEl.classList.contains("is-flipped")) return;
      cardEl.classList.add("is-flipped");
  
      const slotEl = cardEl.closest(".result-slot");
      const slotIndex = slotEl ? Number(slotEl.dataset.slot) : null;
      document.dispatchEvent(
        new CustomEvent("tarot:cardFlipped", { detail: { slotIndex, cardEl } })
      );
  
      const allCards = document.querySelectorAll("#result-cards .card");
      const flippedCards = document.querySelectorAll("#result-cards .card.is-flipped");
      if (allCards.length > 0 && allCards.length === flippedCards.length) {
        document.dispatchEvent(new CustomEvent("tarot:allCardsFlipped"));
      }
    }
  
    const flipTimers = new Set();

    function flipAllCards() {
      if (flipTimers.size > 0) return;

      const unflipped = document.querySelectorAll("#result-cards .card:not(.is-flipped)");
      unflipped.forEach((card, idx) => {
        const timer = setTimeout(() => {
          flipTimers.delete(timer);
          flipSingleCard(card);
        }, idx * 260);
        flipTimers.add(timer);
      });
    }
  
    function resetResultCards() {
      flipTimers.forEach((timer) => clearTimeout(timer));
      flipTimers.clear();
      document.querySelectorAll("#result-cards .card").forEach((card) => {
        card.classList.remove("is-flipped", "is-reversed");
      });
    }
  
    // =========================================================
    // 7. 基礎 UI 互動（字數計算、分類按鈕、歷史側邊欄）
    // =========================================================
    function initBaseUI() {
      const textarea = document.getElementById("question-input");
      const currentSpan = document.getElementById("char-current");
      if (textarea && currentSpan) {
        const maxLen = Number(textarea.getAttribute("maxlength")) || 150;
        const update = () => {
          const len = textarea.value.length;
          currentSpan.textContent = String(len);
          if (len >= maxLen - 15) {
            currentSpan.style.color = "var(--gold-primary)";
            currentSpan.style.fontWeight = "700";
          } else {
            currentSpan.style.color = "";
            currentSpan.style.fontWeight = "";
          }
        };
        textarea.addEventListener("input", update);
        update();
      }
  
      const categoryGroup = document.getElementById("category-group");
      if (categoryGroup) {
        categoryGroup.addEventListener("click", (e) => {
          const btn = e.target.closest(".category-btn");
          if (!btn) return;
          categoryGroup
            .querySelectorAll(".category-btn")
            .forEach((item) => item.classList.remove("is-active"));
          btn.classList.add("is-active");
        });
      }
  
      const drawer = document.getElementById("history-panel");
      const btnOpen = document.getElementById("btn-toggle-history");
      const btnClose = document.getElementById("btn-close-history");
      if (drawer && btnOpen) {
        btnOpen.addEventListener("click", () => drawer.classList.remove("hidden"));
      }
      if (drawer && btnClose) {
        btnClose.addEventListener("click", () => drawer.classList.add("hidden"));
      }
    }
  
    // =========================================================
    // 8. 初始化綁定與對外介面
    // =========================================================
    document.addEventListener("DOMContentLoaded", () => {
      initBaseUI();
      initSpreadDragScroll();
  
      const btnShuffle = document.getElementById("btn-shuffle");
      const deckStack = document.getElementById("deck-stack");
      if (btnShuffle) btnShuffle.addEventListener("click", playShuffle);
      if (deckStack) deckStack.addEventListener("click", playShuffle);
  
      const btnCut = document.getElementById("btn-cut");
      const cutPiles = document.getElementById("cut-piles");
      if (btnCut) btnCut.addEventListener("click", startCut);
      if (cutPiles) {
        cutPiles.addEventListener("click", (e) => {
          const pile = e.target.closest(".cut-pile");
          if (pile) completeCut(Number(pile.dataset.pile));
        });
      }
  
      const resultGrid = document.getElementById("result-cards");
      if (resultGrid) {
        resultGrid.addEventListener("click", (e) => {
          const card = e.target.closest(".card");
          if (card) flipSingleCard(card);
        });
      }
  
      const btnFlipAll = document.getElementById("btn-flip-all");
      if (btnFlipAll) btnFlipAll.addEventListener("click", flipAllCards);
    });
  
    window.TarotAnimations = {
      playMeditation,
      initDeckRitual,
      playShuffle,
      startCut,
      spread78Cards,
      flipSingleCard,
      flipAllCards,
      resetResultCards,
      isDraggingSpread: () => isDraggingSpread,
    };
  })();
