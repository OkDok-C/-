import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

app = Flask(__name__)
CORS(app)

# 自動讀取環境變數 GEMINI_API_KEY
client = genai.Client()

@app.route("/api/tarot-reading", methods=["POST"])
def tarot_reading():
    data = request.get_json() or {}
    question = data.get("question", "近期整體運勢")
    category = data.get("category", "綜合運勢")
    cards = data.get("cards", [])

    print("前端傳入的原始 cards 資料:", cards)

    def format_card(idx, c):
        name_zh = c.get("nameZh") or c.get("name") or "未知牌卡"
        name_en = c.get("nameEn", "")
        full_name = f"{name_zh} ({name_en})" if name_en else name_zh
        pos_text = "逆位" if c.get("isReversed") is True else "正位"
        return f"- 位置 {idx+1}：{full_name}（{pos_text}）"

    cards_desc = "\n".join([format_card(i, c) for i, c in enumerate(cards)])


    prompt = f"""你是一位專業、溫暖且具洞察力的塔羅占卜師。
請根據使用者的問題、分類與抽出的三張塔羅牌（過去、現在、未來），給出量身訂做的深度解讀。
占卜主題：{category}
使用者問題：{question}
抽出的牌陣：
{cards_desc}

請務必嚴格以 JSON 格式回覆，包含以下兩個欄位（不要加上 markdown 標記）：
- "summary": 整體局勢與針對問題的總結解讀（約 120-180 字）
- "advice": 結合三張牌給出的具體行動建議（約 120-180 字，請直接分 2 段撰寫，每段之間用換行隔開，絕對不要加任何「建議你採取以下行動：」之類的開場白）"""

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        result = json.loads(response.text)
        return jsonify({
            "summary": result.get("summary", ""),
            "advice": result.get("advice", ""),
        })
    except Exception as e:
        print("Gemini 解牌發生錯誤:", e)
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
