(() => {
  const STORAGE_KEY = "tarowhy.history";
  const MAX_RECORDS = 10;
  const positions = ["過去", "現在", "未來"];

  let currentReading = null;

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const records = raw ? JSON.parse(raw) : [];
      return Array.isArray(records) ? records.slice(0, MAX_RECORDS) : [];
    } catch (error) {
      console.warn("無法讀取占卜紀錄", error);
      return [];
    }
  }

  function renderHistory() {
    const list = document.getElementById("history-list");
    const records = loadRecords();
    list.replaceChildren();

    if (records.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-history";
      empty.textContent = "目前還沒有占卜紀錄喔！";
      list.append(empty);
      return;
    }

    records.forEach((record) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn-ghost btn-full";
      button.textContent = `${record.question}｜${new Date(
        record.timestamp
      ).toLocaleString("zh-TW")}`;

      button.addEventListener("click", () => {
        currentReading = record;
        document.getElementById("history-panel").classList.add("hidden");
        document.dispatchEvent(
          new CustomEvent("tarot:historySelected", { detail: record })
        );
      });

      list.append(button);
    });
  }

  function save(reading) {
    const record = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...reading,
    };

    currentReading = record;

    try {
      const records = [record, ...loadRecords()].slice(0, MAX_RECORDS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      renderHistory();
    } catch (error) {
      console.warn("無法儲存占卜紀錄", error);
    }
  }

  async function copyResult() {
    if (!currentReading) {
      alert("請先翻開三張牌，完成解讀後再複製。");
      return;
    }

    const { question, category, cards, summary, advice } = currentReading;

    const cardLines = cards.map((card, index) => {
      const orientation = card.isReversed ? "逆位" : "正位";
      return `${positions[index]}｜${card.nameZh}（${orientation}）`;
    });

    const text = [
      `問題：${question}`,
      `類別：${category}`,
      "",
      ...cardLines,
      "",
      `摘要：${summary}`,
      "",
      `建議：${advice}`,
      "",
      "— 來自 TAROTWHY 星象塔羅指引",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      alert("已複製占卜結果！");
    } catch (error) {
      console.warn("無法複製占卜結果", error);
      alert("複製失敗，請用本機網址開啟網頁後再試一次。");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHistory();

    document.getElementById("btn-clear-history").addEventListener("click", () => {
      if (!confirm("確定要清空所有占卜紀錄嗎？")) return;

      try {
        localStorage.removeItem(STORAGE_KEY);
        renderHistory();
      } catch (error) {
        console.warn("無法清空占卜紀錄", error);
        alert("清空失敗，請再試一次。");
      }
    });

    document.getElementById("btn-copy-result").addEventListener("click", copyResult);
  });

  window.TarotHistory = {
    save,
    clearCurrentReading() {
      currentReading = null;
    },
  };
})();
