# 3D 波形實驗室

在瀏覽器裡操作函數波產生器與示波器的 3D 虛擬實驗室，適合高一學生，附語音教學。免安裝、免登入、不需後端，可直接放上 GitHub Pages。

![實驗室全景](assets/images/preview-lab.png)

## 線上使用

啟用 GitHub Pages 後的網址（請換成自己的帳號與儲存庫名稱）：

```text
https://你的帳號.github.io/wave-lab-3d/
```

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
├── README.md                   專案說明
├── THIRD_PARTY_NOTICES.md      第三方函式庫授權
├── .nojekyll                   讓 GitHub Pages 直接發布檔案
├── .gitignore
├── assets/
│   ├── css/
│   │   └── style.css           版面與配色
│   ├── js/
│   │   ├── vendor.min.js       three.js 與 GSAP（已打包，勿修改）
│   │   ├── lessons.js          教學文字、任務、測驗題、學生提問
│   │   └── app.js              3D 場景、訊號模型、儀器、語音、互動
│   └── images/                 網站圖示與 README 截圖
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

## 修改教材

| 想改的內容 | 檔案 | 位置 |
|---|---|---|
| 教學旁白、黑板重點、任務 | `assets/js/lessons.js` | `CHAPTERS` |
| 測驗題 | `assets/js/lessons.js` | `QUIZ`：題目、選項、正解（從 0 起算）、解析 |
| 學生提問 | `assets/js/lessons.js` | `NPCQ` |
| 室溫 | `assets/js/app.js` | `TEMP`（改了之後，第 7 章的聲速答案也要一起改） |
| 配色與字級 | `assets/css/style.css` | 開頭的 `:root` 與 `body` |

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

**更新後畫面沒變？** 按 Ctrl + F5（Mac 為 Cmd + Shift + R）。

**畫面不順？** 關閉其他分頁，並在瀏覽器設定開啟硬體加速。

## 隱私

不收集任何學生資料。只有完成進度存在使用者自己的瀏覽器（localStorage）。

## 使用技術

three.js、GSAP、Web Audio API、Web Speech API、Canvas 2D。第三方授權見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
