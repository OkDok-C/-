(() => {
  const topics = {
    love: {
      label: "感情",
      lenses: ["你過去習慣怎麼表達需求", "你希望對方理解什麼", "彼此是否願意回應對方的需求"],
      action: "挑一件最近發生的事，用「當……發生時，我感到……，我希望……」寫下你想說的話。找合適的時機聊一件事就好。",
      pause: "把對方實際說過的話和你的猜測分開寫。選一個你最想確認的地方，等情緒穩定後再開口。",
      check: "留意對方是否聽懂了你的需求，以及你聽完對方的想法後是否還有疑問。",
    },
    career: {
      label: "事業",
      lenses: ["以往的工作經驗或決策習慣", "手上最能推進的任務", "接下來值得驗證的職涯方向"],
      action: "選一項本週能推進的任務，寫下要交付的成果，安排三十分鐘做出第一個可給人回饋的版本。",
      pause: "列出目前最影響進度的一個障礙，分辨它是資訊、資源還是時間的問題，再找一個人確認你的判斷。",
      check: "一週後回看，你是否交出一個具體成果，或拿到足以調整方向的回饋。",
    },
    study: {
      label: "學業",
      lenses: ["以往有效或容易卡住的讀書方法", "目前最需要補強的觀念", "下一階段可以練習的能力"],
      action: "挑一個單元，先用自己的話說出觀念，再限時做一道新題。訂正後寫下一句解題時要記得的提醒。",
      pause: "拿一道最近答錯的題目，找出第一個出錯的步驟。回去複習那個觀念，再用一道同類題檢查。",
      check: "隔天做一道沒看過的同類題，看看能不能自己說出每一步的理由。",
    },
    general: {
      label: "綜合運勢",
      lenses: ["最近反覆出現的習慣或情境", "當下能掌握的一件事", "做出小調整後值得留意的變化"],
      action: "選一件今天能處理的小事，設定十分鐘開始。結束後記下做了什麼，以及下一步還需要什麼。",
      pause: "把眼前的困擾分成「我能做的」和「需要時間或他人配合的」，先選一件能在十分鐘內完成的事。",
      check: "過幾天回看，哪個做法讓事情更清楚，哪個部分還值得慢一點處理。",
    },
  };
  const positions = ["過去根源", "現在狀態", "未來方向"];

  // 原本寫好的本地深度規則解牌，保留作為斷線/無後端時的備援機制 (Fallback)
  function getFallbackReading({ question, category, cards }) {
    const topic = Object.hasOwn(topics, category) ? topics[category] : topics.general;
    const [past, present, future] = cards.map((card) => {
      const info = card.isReversed ? card.reversed : card.upright;
      return {
        name: card.nameZh,
        isReversed: card.isReversed,
        orientation: card.isReversed ? "逆位" : "正位",
        keywords: info.keywords.slice(0, 2),
        meaning: info.meaning,
      };
    });

    const focus = question?.trim();
    const opening = focus
      ? `你想釐清的是「${focus}」。用${topic.label}作為切入點，可以把問題拆成三個部分。`
      : `從${topic.label}出發，可以用這三張牌整理你目前的處境。`;

    const priority = present.isReversed
      ? `當下先留意「${present.keywords[0]}」出現在哪個具體情境，再決定要調整什麼。`
      : `當下可以把「${present.keywords[0]}」變成一件做得到的小事，先試一次再觀察結果。`;

    const summary = [
      opening,
      `過去的「${past.keywords[0]}」可以拿來回顧你怎麼走到現在。${priority}接下來則可以用「${future.keywords[0]}」當作觀察方向。`,
    ].join("\n\n");

    const prompts = [
      past.isReversed
        ? `回想${topic.lenses[0]}。這個做法曾在哪種情境有用？現在有什麼條件變了？`
        : `回想${topic.lenses[0]}。有哪一次的經驗能成為你現在的參考？`,
      `把這張牌放回${topic.lenses[1]}來看。你能舉出一個最近真的發生過的例子嗎？`,
      future.isReversed
        ? `留意${topic.lenses[2]}。如果進展不如預期，可以先縮小嘗試的範圍，再決定是否調整方向。`
        : `留意${topic.lenses[2]}。可以先做一次小規模的嘗試，看看實際反應是否值得繼續投入。`,
    ];

    const advice = [past, present, future].map((card, index) => [
      `【${positions[index]}｜${card.name}（${card.orientation}）】`,
      `關鍵字：${card.keywords.join("、")}`,
      card.meaning,
      prompts[index],
    ].join("\n"));

    advice.push(`【下一步】\n${present.isReversed ? topic.pause : topic.action}`);
    advice.push(`【回頭檢視】\n${topic.check}`);

    return { summary, advice: advice.join("\n\n") };
  }

  // 主函式：優先透過 HTTP POST 連線後端 AI 伺服器，失敗時無縫切換備援解牌
  async function getReading({ question, category, cards }) {
    if (!Array.isArray(cards) || cards.length !== positions.length) {
      throw new Error("時間流牌陣需要三張牌。");
    }

    const API_URL = "https://iuo6scc8e6.onrender.com/api/tarot-reading";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, category, cards }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!data.summary || !data.advice) {
        throw new Error("API 回傳格式不完整");
      }

      // 依序組裝成前端認識的卡片格式（包含「▼ 延伸解讀」）
      const details = Array.isArray(data.cardDetails) ? data.cardDetails : [];
      const formattedCards = cards.map((card, index) => {
        const info = card.isReversed ? card.reversed : card.upright;
        const orientation = card.isReversed ? "逆位" : "正位";
        const keywords = info.keywords.slice(0, 2).join("、");
        const lines = [
          `【${positions[index]}｜${card.nameZh}（${orientation}）】`,
          `關鍵字：${keywords}`,
          info.meaning,
        ];
        if (details[index]) {
          lines.push(details[index]);
        }
        return lines.join("\n");
      });

      // 組裝最後兩張並排的行動卡片（避免奇數格空白）
      if (Array.isArray(data.advice) && data.advice.length >= 2) {
        formattedCards.push(`【下一步】\n${data.advice[0]}`);
        formattedCards.push(`【回頭檢視】\n${data.advice[1]}`);
      } else {
        const adviceText = Array.isArray(data.advice)
          ? data.advice.join("\n\n")
          : String(data.advice);
        formattedCards.push(adviceText);
      }

      return { summary: data.summary, advice: formattedCards.join("\n\n") };

    } catch (error) {
      console.warn("後端 AI 未連線，切換為本地備援解牌：", error);
      return getFallbackReading({ question, category, cards });
    }
  }

  window.TarotInterpreter = { getReading };
})();
