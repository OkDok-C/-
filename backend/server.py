import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

app = Flask(__name__)
CORS(app)

# 自動讀取 .env 裡的 OPENAI_API_KEY
client = OpenAI()

CATEGORY_MAP = {
    "general": "綜合運勢",
    "love": "感情關係",
    "career": "事業發展",
    "study": "學業考試"
}

@app.route("/api/tarot-reading", methods=["POST"])
def tarot_reading():
    try:
        data = request.get_json()
        question = data.get("question", "我近期的運勢指引是什麼？")
        category_key = data.get("category", "general")
        category_name = CATEGORY_MAP.get(category_key, category_key)
        cards = data.get("cards", [])

        if len(cards) != 3:
            return jsonify({"error": "需要提供 3 張牌卡資料"}), 400

        positions = ["過去根源", "現在狀態", "未來方向"]
        cards_desc = []
        for i, card in enumerate(cards):
            orientation = "逆位" if card.get("isReversed") else "正位"
            info = card.get("reversed") if card.get("isReversed") else card.get("upright")
            keywords = "、".join(info.get("keywords", []))
            cards_desc.append(
                f"{i+1}. 【{positions[i]}】{card.get('nameZh')}（{orientation}）｜關鍵字：{keywords}｜基礎牌義：{info.get('meaning')}"
            )

        system_prompt = (
            "你是 TAROWHY 專屬的塔羅占卜師，語氣溫柔、真誠且具洞察力。"
            "請嚴格結合使用者的「占卜主題＋具體問題＋過去／現在／未來三張牌與正逆位」作答，語氣自然、避免空泛套話。"
            "你必須以合法的 JSON 格式回覆，包含 summary 與 advice 兩個字串欄位。"
            "advice 欄位中的每個段落務必以全形中括號【】開頭，並用雙換行（\\n\\n）分隔。"
        )

        user_prompt = f"""
【占卜主題】：{category_name}
【使用者問題】：{question}
【抽出的三張牌】：
{chr(10).join(cards_desc)}

請輸出以下 JSON 結構：
{{
  "summary": "用 2～3 句話總結這三張牌連貫起來的核心能量與整體趨勢。",
  "advice": "【{positions[0]}｜{cards[0].get('nameZh')}（{'逆位' if cards[0].get('isReversed') else '正位'}）】\\n結合問題針對過去根源的深度延伸解讀（約 60-80 字）。\\n\\n【{positions[1]}｜{cards[1].get('nameZh')}（{'逆位' if cards[1].get('isReversed') else '正位'}）】\\n結合問題針對現在狀態的深度延伸解讀（約 60-80 字）。\\n\\n【{positions[2]}｜{cards[2].get('nameZh')}（{'逆位' if cards[2].get('isReversed') else '正位'}）】\\n結合問題針對未來方向的深度延伸解讀（約 60-80 字）。\\n\\n【行動建議】\\n給使用者 2 點具體、溫暖且可執行的下一步建議。"
}}
"""

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.7
        )

        result_json = json.loads(response.choices[0].message.content)
        return jsonify(result_json)

    except Exception as e:
        print("OpenAI 解牌發生錯誤：", e)
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    # 雲端平台會自動提供 PORT 環境變數，本機測試時預設使用 5000
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)