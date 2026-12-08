# 3D 波形實驗室

在瀏覽器裡操作函數波產生器與示波器的 3D 虛擬實驗室，適合高一學生，附語音教學。免登入、不需後端，可直接放上 GitHub Pages。

- **RWD 響應式版面**：電腦、平板、手機直放與橫放都有專屬排版。
- **PWA 漸進式網頁應用程式**：可安裝到桌面或手機主畫面，第一次開啟後**沒有網路也能上課**。

![實驗室全景](assets/images/preview-lab.png)

## 線上使用

啟用 GitHub Pages 後的網址（請換成自己的帳號與儲存庫名稱）：

```text
https://你的帳號.github.io/wave-lab-3d/
```

## 支援裝置與版面（RWD）

| 裝置 | 視窗條件 | 版面 |
|---|---|---|
| 大螢幕、投影 | 寬 ≥ 1600 px | 左 3D、右課程（面板 460 px） |
| 筆電、桌機 | 寬 1181–1599 px | 左 3D、右課程（面板 400 px） |
| 平板橫放、小筆電 | 寬 821–1180 px | 左 3D、右課程（面板 340 px，字級略縮） |
| 平板直放、手機直放 | 寬 ≤ 820 px 且高 > 500 px | 上 3D、下課程；按鈕列可左右滑動 |
| 手機橫放 | 高 ≤ 500 px | 維持左右兩欄，面板與按鈕壓縮 |
| 小手機 | 寬 ≤ 380 px | 再縮小字級與間距 |

其他細節：

- 使用 `100dvh`，手機網址列伸縮時畫面不會被切掉。
- 支援 iPhone 瀏海與圓角（`viewport-fit=cover` 與 `safe-area-inset`）。
- 所有按鈕至少 44 px 高，方便手指點按；觸控裝置不會殘留滑鼠懸停顏色。
- 3D 畫面以 `ResizeObserver` 隨容器自動調整解析度，手機會降低像素比以維持流暢。
- 列印時只印出課程文字。

> 「上下排版」的斷點同時寫在 `assets/css/style.css` 與 `assets/js/app.js`（`STACK`），修改時兩處要一致。

## 安裝成 App 與離線使用（PWA）

網站放上 GitHub Pages（HTTPS）後即具備 PWA 功能：

| 裝置 | 安裝方式 |
|---|---|
| Chrome、Edge（電腦） | 網址列右側的「安裝」圖示，或頁面下方出現的「安裝」提示 |
| Android（Chrome） | 選單 ⋮ →「安裝應用程式」或「加到主畫面」 |
| iPhone、iPad（Safari） | 分享按鈕 →「加入主畫面」 |

- **第一次開啟**時會在背景下載全部檔案（約 1 MB），完成後出現「已完成離線準備」。之後斷網也能開啟與操作。
- **線上語音**：部分瀏覽器的中文語音需要網路；離線時仍可使用裝置內建語音（若有安裝）。
- **更新**：網站有新版本時，頁面下方會出現「有新版本的實驗室」，按「立即更新」即可，不會在上課途中自動重新整理。
- 以 `file://` 直接開啟 `index.html` 時不會啟用 PWA，其他功能正常。

### 發布新版本（重要）

修改任何網站檔案後，請打開 `sw.js`，把第一行附近的版本號加 1：

```js
const VERSION = 'v2';   // 原本是 'v1'
```

否則已安裝的使用者會一直看到舊的快取。若新增檔案（例如新圖片），也要加進 `sw.js` 的 `SHELL` 清單。

## 學習目標

1. 說出函數波產生器與示波器各部分的功能。
2. 正確完成開機、接線、設定訊號、調整畫面與觸發。
3. 由格數讀出 Vpp 與週期，並換算頻率。
4. 用李賽氏圖形判斷相位差與頻率比。
5. 說明拍音、聲速測量與 RC 電路的原理。

## 課程內容

| 章 | 主題 | 內容 |
|---|---|---|
| 1 | 走進實驗室 | 週期、頻率、峰對峰值 |
| 2 | 認識函數波產生器 | 波形、頻率、振幅、偏移、相位、輸出 |
| 3 | 認識示波器 | 垂直、水平、觸發、耦合、功能鍵、校正訊號 |
| 4 | 動手操作 | 六個任務，含隨機神祕訊號 |
| 5 | 聲音與拍音 | 音調、響度、音色、拍頻 |
| 6 | 李賽氏圖形 | 相位差、頻率比、求未知頻率 |
| 7 | 聲速與 RC 電路 | 移動麥克風量波長、充放電、低通濾波 |
| 8 | 學習測驗 | 10 題選擇題，附解析 |

![李賽氏圖形](assets/images/preview-lissajous.png)

## 操作方式

| 動作 | 電腦 | 手機、平板 |
|---|---|---|
| 旋轉視角 | 左鍵拖曳 | 單指拖曳 |
| 縮放 | 滾輪 | 雙指開合 |
| 回到全景 | 上方「回到全景」 | 同左 |
| 轉旋鈕 | 按住旋鈕拖曳 | 點旋鈕後按「左轉、右轉」 |
| 按按鈕 | 點一下 | 點一下 |
| 接線 | 先點輸出端，再點輸入端 | 同左 |
| 拔線 | 點一下已接線的輸入端 | 同左 |
| 與人物對話 | 點人物或名牌 | 同左 |

## 檔案結構

```text
wave-lab-3d/
├── index.html                  首頁（網站入口）
├── manifest.webmanifest        PWA 設定：名稱、圖示、主題色、啟動方式
├── sw.js                       Service Worker：離線快取與版本更新
├── README.md                   專案說明
├── THIRD_PARTY_NOTICES.md      第三方函式庫授權
├── .nojekyll                   讓 GitHub Pages 直接發布檔案
├── .gitignore
├── assets/
│   ├── css/
│   │   └── style.css           版面、配色與 RWD 斷點
│   ├── js/
│   │   ├── vendor.min.js       three.js 與 GSAP（已打包，勿修改）
│   │   ├── lessons.js          教學文字、任務、測驗題、學生提問
│   │   ├── app.js              3D 場景、訊號模型、儀器、語音、互動
│   │   └── pwa.js              註冊 Service Worker、安裝與更新提示
│   ├── icons/                  PWA 圖示
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── icon-maskable-512.png   Android 自適應圖示（含安全邊界）
│   │   └── apple-touch-icon.png    iPhone、iPad 主畫面圖示
│   └── images/
│       ├── favicon.svg         分頁圖示
│       ├── preview-lab.png     README 截圖、PWA 安裝畫面截圖
│       └── preview-lissajous.png
└── tools/                      選用：重新打包函式庫時才需要
    ├── package.json
    └── vendor-entry.js
```

## 部署到 GitHub Pages

1. 在 GitHub 按 **New repository**，名稱填 `wave-lab-3d`，選 **Public**，建立。
2. 在新儲存庫頁面點 **uploading an existing file**。
3. 先解壓縮，再打開 `wave-lab-3d` 資料夾，把**裡面的所有檔案與資料夾**拖進網頁，按 **Commit changes**。`index.html` 必須在儲存庫最上層。
4. 進入 **Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 **main** 與 **/ (root)**，按 **Save**。
5. 等待約一到數分鐘，重新整理 Pages 頁面就會看到網址。

若習慣使用指令（請先建立空的儲存庫）：

```bash
cd wave-lab-3d
git init -b main
git add .
git commit -m "新增 3D 波形實驗室"
git remote add origin https://github.com/你的帳號/wave-lab-3d.git
git push -u origin main
```

## 在自己的電腦開啟

直接用瀏覽器開啟 `index.html` 即可，3D 與互動不需連線。部分瀏覽器的線上語音需要網路。

要在本機測試 PWA（Service Worker 需要 http 或 https），可在專案資料夾執行：

```bash
python -m http.server 8000
```

再開啟 `http://localhost:8000/`。在 Chrome 開發人員工具的 **Application** 分頁可檢查 Manifest、Service Worker 與快取；**Lighthouse** 可檢測 PWA 與行動版表現。

## 修改教材

| 想改的內容 | 檔案 | 位置 |
|---|---|---|
| 教學旁白、黑板重點、任務 | `assets/js/lessons.js` | `CHAPTERS` |
| 測驗題 | `assets/js/lessons.js` | `QUIZ`：題目、選項、正解（從 0 起算）、解析 |
| 學生提問 | `assets/js/lessons.js` | `NPCQ` |
| 室溫 | `assets/js/app.js` | `TEMP`（改了之後，第 7 章的聲速答案也要一起改） |
| 配色與字級 | `assets/css/style.css` | 開頭的 `:root` 與 `body` |
| 各裝置版面 | `assets/css/style.css` | 檔案最後的「RWD 補強」 |
| App 名稱、主題色 | `manifest.webmanifest` | `name`、`short_name`、`theme_color`（`index.html` 的 `theme-color` 也一起改） |
| 離線快取清單、版本 | `sw.js` | `VERSION`、`SHELL` |

測驗以每題 10 分計算，請維持 10 題。

## 物理模型與限制

- 聲速採 v = 331.5 + 0.6T（T 為攝氏溫度），預設 25 °C，即 346.5 m/s。
- 麥克風訊號只計算傳播延遲，未模擬距離衰減、回音與雜訊。
- RC 電路 R = 1 kΩ、C = 0.1 µF，τ = 0.1 ms，截止頻率約 1592 Hz；不計儀器內阻。
- 李賽氏圖形：上邊切點數 : 右邊切點數 = f(CH2) : f(CH1)，圖形退化成線時請先改變相位。
- 儀器為教學用通用機型，按鍵位置可能與學校實機不同。

## 常見問題

**沒有語音？** 語音使用裝置內建的中文語音，建議用 Chrome 或 Edge。仍無聲時請確認系統已安裝中文（臺灣）語音。

**喇叭沒有聲音？** 確認裝置音量、「喇叭聲 開」、產生器輸出鍵亮起，且線已接到喇叭。

**畫面空白或顯示 404？** 確認 `index.html` 在儲存庫最上層，且 `assets` 資料夾有一起上傳，大小寫相同。

**更新後畫面沒變？** 確認 `sw.js` 的 `VERSION` 已加 1；使用者端等待「有新版本」提示後按「立即更新」。仍未更新時，關閉所有此網站的分頁再重新開啟，或按 Ctrl + F5（Mac 為 Cmd + Shift + R）。

**沒有出現「安裝」？** 必須透過 HTTPS（GitHub Pages）開啟；iPhone、iPad 請用 Safari 的「加入主畫面」。已安裝過的裝置不會再出現提示。

**想清除離線資料？** 瀏覽器設定 → 網站設定 → 找到本網站 → 清除資料；已安裝的 App 解除安裝即可。

**畫面不順？** 關閉其他分頁，並在瀏覽器設定開啟硬體加速。

## 隱私

不收集任何學生資料。只有完成進度存在使用者自己的瀏覽器（localStorage），離線快取存在瀏覽器的 Cache Storage，皆不會上傳。

## 使用技術

three.js、GSAP、Web Audio API、Web Speech API、Canvas 2D、Service Worker、Web App Manifest、CSS Media Queries。第三方授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
