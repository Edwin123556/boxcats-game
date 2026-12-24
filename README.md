# 紙箱貓幫

直式手機策略遊戲。帶著橘貓在老家地板上搶紙箱，把整間房間的箱子都變成你的。離線就能玩，沒有廣告，也不收費。

<p><img src="docs/home.png" width="240" alt="首頁"> <img src="docs/play.png" width="240" alt="拖曳出兵"> <img src="docs/battle.png" width="240" alt="四個貓幫混戰"></p>

## 安裝

下載 [`dist/boxcats-1.0.apk`](dist/boxcats-1.0.apk)，在 Android 8.0 以上的手機點開安裝。只用到震動權限，不連網。

## 玩法

- 按住自己的橘色紙箱，拖到另一個再放開，貓就會衝過去。對方數字歸零，箱子就是你的。
- 一次拖過好幾個自己的箱子，可以一起出兵。連點兩下會全選。
- 下方可以選派出 25%、50%、75% 或全部。
- 點一下自己的箱子可以升級，或改建成水槍塔、罐頭站、厚紙堡，隨關卡陸續開放。
- 家具會擋路，貓會自己繞過去。路線變紅，表示會被敵方水槍噴到。
- 六種技能不限次數：集合、午睡、貓草、紙箱罩、水球、小魚乾。
- 玩到一半離開，下次可以從那一局接著玩。

共 24 關，分客廳、廚房、陽台三個場景，另有三種難度的隨機對戰。

## 資料夾

| 位置 | 內容 |
|---|---|
| `game/` | 遊戲本體。`engine.js` 是規則，`art.js` 是美術，`ui.js` 是操作和畫面 |
| `game/sim.js` | 讓電腦試玩，用來調整難度 |
| `android/` | APK 外殼和打包程式 |
| `dist/` | 安裝檔 |

想在電腦上玩，直接用瀏覽器開 `game/index.html`。

## 重新打包

需要 `aapt`、`dalvik-exchange`、`zipalign`、`apksigner`、JDK 和 Android 23 平台檔（Debian、Ubuntu 可用 apt 安裝）。

```bash
cd android
export KEY=/簽章的位置/sign.jks
export KS_PASS=簽章密碼
./build.sh
```

簽章檔和密碼沒有放在這裡，請自己保管。新版要用同一個簽章，才能直接覆蓋安裝並保留進度。

改過 `game/` 之後，要先執行 `python3 assets.py`，把遊戲和字型重新放進 `android/assets/`。它需要 `fonttools`、`brotli`，以及 npm 上的 `@fontsource` 字型套件。

## 字型

安裝檔內嵌的字型採用 SIL Open Font License，授權全文在 `android/assets/FONT-LICENSES.txt`。
