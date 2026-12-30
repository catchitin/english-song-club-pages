# english-song-club-pages

English Song Cover Club 公開歌單／欣賞頁的**靜態鏡像**。

- 來源：GAS Web App（HtmlService）公開頁；`.github/workflows/mirror.yml` 每小時抓取發佈
- 為什麼：GAS 的 Google iframe 外殼在手機（LINE WebView／行動 Safari）常打不開；靜態頁手機秒開
- 網址：https://catchitin.github.io/english-song-club-pages/ （`appreciate.html`＝上週作品欣賞）
- 資料新鮮度：最多慢 1 小時；正本永遠是 GAS `/exec`
- 隱私：內容與公開 `/exec` 完全相同（只有英文 display 名）

`static/` 放刻意版本化的獨立頁面，部署時原樣併入 `out/`。舊 `lab/reminders/` 自 2026-09-20 停用，只保留歷史檔案，不更新或作為驗收來源。

## 個人翻唱作品集

從 LINE「我的作品」開啟原有的 `me-姓名.html`，或在主唱名單點名字。社員照常交歌，公開鏡像更新時專輯就會跟著更新。前三首優先呈現有連結的 MVP，依新到舊補上其他作品。剩下的分為「更多翻唱」與無公開連結的「歷年紀錄」。有公開文字才會出現「看心得」或「看評語」。外部平台可能另需登入。

打開「找作品」，輸入歌名、歌手或主題，就能連同收合的舊作一起找。可依歌單原有的季別篩選，或按播放方式選擇「有連結」與「可站內聽」。有對應作品時才會提供站內篩選，播放仍視原平台權限而定。以空格組合多個關鍵字，會比對歌名、成員、主題、季別與日期。歌單與作品集共用搜尋和播放器的網址判斷。畫面列出符合的首數、不同主題數和有連結的首數。清除篩選會還原原本展開的區段。篩選只在當頁運作，不另發查詢或儲存搜尋紀錄。

「分享專輯」呼叫裝置的分享選單，可改用「複製連結」。專輯網址不帶瀏覽參數。抓取預覽時使用個人標題和社團共用封面，顯示方式依分享平台而定。「複製這首」只複製公開顯示名、歌名與原作品連結。系統不支援剪貼簿時會顯示可手動選取的內容。

`site/album.js` 和 `site/album.css` 在鏡像時併入既有兩個版本化檔案。資料只取自公開歌單，沿用原始顯示名和作品網址，不另建名單或寫入個人設定。離線驗證用 `node tests/album.browser.cjs out`，涵蓋每位社員、分享備援、空資料、六個寬度與大字模式。

## 網站造型

主站與個人專輯共用導覽列。螢幕寬度在 920 像素以內時，左上角的三條線會打開側欄。最上方的「換造型」和右上角共用同一份清單，下方依「聽歌、社團、探索」分組。可點關閉、點外側、向左滑或按 Esc 收起。寬螢幕或不支援原生對話框的瀏覽器沿用原導覽列。連結與目前頁面取自各頁的 `#nav`。

主站和個人作品集往下捲時會固定頂端列，收起頁首裝飾。手機保留側欄選單、返回和換造型，電腦同時固定橫向導覽。長頁右下角的「回到頁首」可直接捲回最上方。

頁首「上一頁」回到前一個站內頁面。在主唱名單內打開作品集可直接返回名單。從站外直接進入內頁時顯示「回首頁」。造型預覽可回到「更多」或社團首頁。

手機和平板從左側欄的「換造型」下方展開「字體大小」，電腦版從右上角展開。拉桿或兩端按鈕可將內文設為 60% 至 200%，每次調整 5 個百分點。內文與心得可放大到兩倍，導覽和圖上文字維持原大小。大字模式的手機按鈕換排，請假表可左右捲動。八款造型共用同一瀏覽器的 `engsong_club_text_v1`，按「還原」即清除設定並回到 100%。調整不重載作品或變更評審順序。

「社團規則」第一條說明目前收 14 人的考量，依每月 200 則免費推播及日常用量估算。此處只更新網站說明，沒有自動限制入群。若社團上限或 [LINE 方案](https://tw.linebiz.com/faq/oa-price/message-price-list/) 更動，同步修訂 `site/themes.js` 的 `memberLimit()`。

側欄的選取色跟隨造型，勾號標示目前頁面。翡翠花園和莓好電台沿用 `garden.svg#radio` 的花草與唱片，三款森林沿用各自的樂團插畫。高度 625 像素以內改用細線分組，保留完整按鈕，開啟時會捲到目前頁面。

八款網站造型共用右上角與側欄選單，改名後保留原有識別碼和選擇。首次進入任一頁，若瀏覽器沒有保存有效選擇，預設為翡翠花園。

| 選單名稱 | 識別碼 | 主要配色與插畫 |
| --- | --- | --- |
| 蜂狂地瓜 | `forest` | 蜂蜜黃、可可棕和台灣黑狗、黑冠麻鷺、石虎 |
| 翡翠花園 | `garden` | 深綠底、花草與唱片 |
| 銀灰黑膠 | `wagtail` | 淺暖灰底、象牙白卡片、深咖啡字與陶紅操作鍵，字重以一般和中等為主。封面保留唱片和白鶺鴒 |
| 兔然開唱 | `forest-rabbit` | 奶油白、草綠和熊、兔、小鳥 |
| 莓好電台 | `berry` | 莓紫、花瓣粉和薄荷綠，保留花束與唱片 |
| 橙光樂團 | `orange` | 珊瑚紅、杏橙和葉綠，保留樹冠、草地和樂團 |
| 奶油圓點 | `light` | 原版亮色的奶油黃與圓點 |
| 霓虹星夜 | `dark` | 原版暗色的深藍與星星 |

原選「岩灰」或「黑膠鶺鴒」的瀏覽器自動沿用銀灰黑膠。小幫手的 [岩灰試玩頁](static/looks/rock.html) 保留原色。

首頁可直接進入作品集、評審、精選輯與規則。選擇存於同一瀏覽器的 `engsong_club_look_v1`，不和小幫手的個人造型連動。舊評審連結保留週次，網址裡的 `theme=light` 不會蓋過新版選擇。瀏覽器封鎖儲存時仍可切換當頁。

莓好電台和橙光樂團沿用[造型預覽的評審頁](https://catchitin.github.io/english-song-club-pages/looks/#review)插畫。作品標題用亮底，心得用深底，橫幅跟著所選週次更新。正式站保留原本的唯讀作品欣賞。

正式 Pages 每次同步在複製靜態資產後執行 `python scripts/install_club_themes.py out`，為主站和個人專輯加上有版本的 `site/themes.css` 與 `site/themes.js`。靜態站保留各頁的 HTML 連結，關閉 GAS 的頁內攔截，換頁後重新整理或回上一頁都以網址為準。主站用公開顯示名配固定角色，名字另開作品集，播放連結不變。公告裡的每週作品連結保留原週次。更多頁進入 `looks/?from=more`，小幫手「換造型」卡使用 `looks/?from=line`。兩者皆為試玩預覽，實際套用在小幫手私訊操作。網站專用的森林插畫和頭像放在 `site/forest-*.svg`，沿用的 LINE 圖示與預覽素材放在 `static/looks/img/`。選單、作品、評審週次和名單仍由原本頁面產生。不要編輯產出的 `out/`。缺少插畫或主要頁面結構變更時停止發布。

執行 `python -m unittest discover -s tests` 檢查同步流程。有 Playwright 的環境可再用 `node tests/club_themes.browser.cjs out` 在本機檢查四種寬度、切換、查歌與評審狀態。可用 `PLAYWRIGHT_MODULE` 和 `CHROMIUM_PATH` 指定已安裝的模組和瀏覽器。

## 歌曲資料與樣式快取

從公開歌單頁取出歌曲清單與樣式，分別建立同目錄的 `songs-data.js` 和 `style.css`。網址的 `?v=` 取自各檔內容。僅替換完全相同的區塊，各頁自己的資料、空清單、專屬樣式和程式維持原樣。抓取或解析失敗時停止發布，保留上一版。先處理本次鏡像，再複製獨立靜態頁。

## 排程保活與故障恢復

- `mirror.yml` 的獨立 `keepalive` job 使用內建 `GITHUB_TOKEN`，每月最多提交一次 `.github/health/scheduler-month.txt`，避免公開 repo 60 天閒置停用。即使抓取 GAS 失敗仍會保活。提交不會遞迴觸發工作流。
- `sync-status.json` 記錄最近一次完整資料同步的 UTC 時間、來源 commit 與 run ID。
- 只改造型時可在 main 手動執行 `gh workflow run refresh-themes.yml --ref main`。流程會核對線上版本與最近一次成功同步的完整發布檔，僅更新造型檔案和引用版本。資料時間不變，造型發布紀錄另存於 `sync-status.json` 的 `theme`。發布檔過期或不符就停止。原本的定時同步照常執行。
- 抓頁最多三個同時請求，保留三次重試、120 秒 timeout 與完整批次成功才發布。mirror job 上限 40 分鐘，避免卡住阻塞後續同步。
- Windows 工作排程器 `EnglishSongClub-PagesWatchdog` 每小時執行 `scripts/watch-mirror.ps1`：官方 GitHub CLI 讀回排程狀態，停用則啟用並補跑；網站超過 3 小時未更新且無進行中工作則補跑，超過 4 小時或連線／首頁異常則通知。同類異常通知間隔至少 6 小時。
- 正常時靜默。排程經 `wscript.exe //B //NoLogo` → `scripts/watch-mirror-hidden.vbs` → 隱藏 PowerShell → GitHub CLI；啟動器以 `WScript.Shell.Run(..., 0, True)` 從建立程序時隱藏視窗，等待完成並傳回原 exit code，避免直接啟動 PowerShell 的黑窗閃現。狀態、恢復與錯誤紀錄在 repo 外 `G:/My Coding/english-song-club-local/pages-watchdog/`。使用已登入 Windows 使用者的 GitHub CLI 正式 OAuth；不存新 token。
- 異常通知無橫幅、無聲寫入 Windows 通知中心並保留七天；系統停用通知或通知服務不可用時只寫本機日誌，不開視窗、不變更 Windows 通知設定，也不阻擋排程安裝。`install-watchdog.ps1` 可重跑安裝；會以官方 Windows Shell API 註冊通知身分，在使用者開始選單存一個必要捷徑（Windows 規定的個人設定位置，其餘資料仍在 G 槽）。通知捷徑也經無主控台啟動器。Windows 已停用使用者通知時，略過捷徑註冊與通知測試。允許通知時才靜默寫入、讀回並移除測試通知。
- 驗證：`python -m unittest discover -s tests`、`powershell.exe -NoProfile -File tests/watchdog.test.ps1`。恢復情境測試使用隔離 mock，不停用正式排程。
- 手動驗證：`powershell.exe -NoProfile -File scripts/watch-mirror.ps1 -NoNotify`，成功 exit 0；異常 exit 1。
- 外部 watchdog 需要此電腦開機、使用者登入、G 槽可用及 gh 授權有效；電腦離線時 GitHub 保活與同步仍持續，但本機恢復／通知暫停。GitHub／GAS 停機或憑證失效仍可能造成延遲，不能保證零中斷。
