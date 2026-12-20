# ✦ TAROTWHY｜星象塔羅指引

**TAROTWHY** 是一款結合沉浸式抽牌儀式與 AI 深度牌義解析的互動式塔羅占卜網頁應用。完整收錄 **78 張偉特塔羅牌**（22 張大阿爾克那＋56 張小阿爾克那），模擬真實牌桌的「靜心默念 → 洗牌 → 三疊切牌 → 78 張弧形攤牌 → 3D 翻牌解讀」體驗。

---

## ✨ 核心功能與占卜流程

1. **情境引導與問題輸入**
   - 支援四大占卜主題切換（綜合運勢、感情關係、事業發展、學業考試）。
   - 提供問題輸入框與即時字數統計（上限 150 字）。
2. **三秒靜心默念儀式**
   - 進入牌桌前觸發全螢幕呼吸光暈與 3 秒倒數過場（支援略過），引導使用者專注於問題。
3. **真實 78 張牌桌互動**
   - **疊牌與洗牌**：透過 Fisher-Yates 演算法真實打亂 78 張牌順序，並隨機指派正位／逆位（各 50% 機率），搭配左右交錯洗牌動畫。
   - **三疊切牌**：將牌組分為左、中、右三疊，依使用者直覺點選重組牌序。
   - **78 張弧形攤牌**：從中央扇形展開完整 78 張交疊牌陣，支援滑鼠左右拖曳與觸控滑動瀏覽，憑直覺挑選 3 張（依序對應「過去・現在・未來」）。
4. **3D 翻牌與深度解牌**
   - 支援點擊單張 3D 翻轉或「一鍵依序全開」，逆位牌卡自動倒轉 180 度呈現。
   - 整合 AI 深度解牌介面（含載入動畫與本地牌義備援機制）。
5. **占卜紀錄與分享**
   - 側邊抽屜式歷史紀錄面板（`localStorage` 本地儲存）與一鍵複製占卜結果。

---

## 🛠️ 使用技術

- **前端基礎**：HTML5、CSS3（CSS Variables、Flexbox / Grid、Glassmorphism 毛玻璃、3D Transform）
- **互動與動畫**：Vanilla JavaScript (ES6+)、Web Animations API
- **資料與儲存**：JSON 78 張完整牌庫、`localStorage` 紀錄存取
- **進階整合**：AI API 客製化牌義生成（含本地備援解牌）
- **後端架構**：Python (Flask)、Flask-CORS、Gunicorn
- **AI 服務**：Google Gemini API（模型：gemini-3.5-flash-lite）
- **雲端部署**：GitHub Pages ＋ Render

---

## 📂 專案資料夾結構

```text
.
├── README.md
├── 前端/
    ├── index.html          # 單頁式三階段畫面骨架與靜心／歷史面板
    ├── style.css           # 深色星空毛玻璃風格、RWD 與 3D 翻牌樣式
    ├── animation.js        # 靜心倒數、洗牌、切牌、78 張弧形展開與翻牌動效
    ├── app.js              # 主流程控制、洗牌切牌演算法、抽牌渲染與事件串接
    ├── history.js          # localStorage 歷史占卜紀錄存取與複製結果（成員 B）
    ├── interpreter.js      # AI API 串接與備援解牌邏輯（成員 C）
    ├── tarotData.json      # 78 張完整塔羅牌中英文名、圖片路徑與正逆位牌義
    └── images/
        ├── card-back.png           # 牌背圖檔（缺圖時自動降級為純 CSS 金線牌背）
        ├── the-fool/card.png       # 大阿爾克那 22 張
        ├── ace-of-wands/card.png   # 小阿爾克那 56 張（權杖／聖杯／寶劍／星幣）
        └── ...（共 78 張）
└── backend/backend/
   ├── server.py           # Flask 後端伺服器與 Gemini API 串接
   └── requirements.txt    # 後端 Python 套件清單
   
```

---

## 🚀 本機啟動方式

由於程式需透過 `fetch("tarotData.json")` 載入牌庫，直接雙擊開啟 `index.html` 會受瀏覽器 CORS 安全限制而無法讀取 JSON，請使用以下任一方式啟動本機伺服器：

### 方法一：使用終端機（Python）
```bash
cd 前端
python3 -m http.server 8000
```
啟動後於瀏覽器開啟：`http://localhost:8000`

### 方法二：使用 VS Code Live Server
1. 在 VS Code 安裝 **Live Server** 擴充套件。
2. 開啟 `前端/index.html`，點擊右下角 **Go Live** 即可預覽。

---

## 🚀 線上體驗（免架設）
開啟網址 https://okdok-c.github.io/-/前端/
補充提醒：因後端部署於 Render 免費方案，若超過 15 分鐘無人使用會進入休眠，首次抽牌解讀可能需等候約 30～50 秒喚醒伺服器。

---

## 👥 團隊分工與模組介面

| 成員 | 角色定位 | 負責檔案 | 主要工作內容 |
| :--- | :--- | :--- | :--- |
| **成員 A** | 前端視覺與互動動畫組 | `index.html`<br>`style.css`<br>`animation.js` | 整體 UI/UX 設計、RWD 排版、靜心儀式、疊牌／洗牌／切牌／78 張弧形展開與 3D 翻牌動畫 |
| **成員 B** | 核心邏輯與狀態管理組 | `app.js`<br>`history.js` | 78 張 Fisher-Yates 洗牌與切牌資料運算、正逆位判定、流程控制、`localStorage` 歷史紀錄與複製分享 |
| **成員 C** | 牌庫資料與 AI 解牌組 | `tarotData.json`<br>`interpreter.js`<br>`images/`<br>`backend/server.py`<br>`backend/requirements.txt`| 78 張牌庫資料與圖檔維護、Prompt 設計、AI API 深度解牌串接與離線備援機制 |

### 內部串接約定（給開發組員參考）
- **動畫全域介面（`window.TarotAnimations`）**
  - `playMeditation(question, callback)`：播放 3 秒靜心過場並於結束後執行回呼
  - `initDeckRitual()`：重置牌桌為初始一疊牌狀態
  - `resetResultCards()`：將結果頁三張牌蓋回牌背並清除逆位狀態
  - `isDraggingSpread()`：判斷使用者是否正在拖曳 78 張牌陣，避免誤觸選牌
- **自訂 DOM 事件**
  - `tarot:deckSpreadReady`：78 張牌展開完成時觸發
  - `tarot:cardFlipped`：使用者翻開任一張結果牌時觸發
  - `tarot:allCardsFlipped`：三張結果牌全數翻開時觸發
- **CSS 狀態開關**
  - `.hidden`（切換顯示／隱藏）、`.is-selected`（已選牌）、`.is-flipped`（3D 翻牌）、`.is-reversed`（逆位 180 度旋轉）

---

## ⚠️ 注意事項

- **API Key 安全**：本專案已透過 Render 後端環境變數安全轉發 AI 請求，前端程式碼與公開儲存庫均不包含真實金鑰。
- **免責聲明**：本專案為網路課程學習作品，所有占卜結果僅供心靈探索與自我對話參考。
