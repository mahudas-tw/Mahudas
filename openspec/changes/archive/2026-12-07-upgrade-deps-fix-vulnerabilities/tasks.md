# Tasks

## 1. 修補漏洞（不含 breaking change）

- [x] 1.1 執行 `npm update` 更新 `package-lock.json`，確認 `npm ls koa path-to-regexp qs moment` 分別為 koa ≥ 2.16.4、path-to-regexp ≥ 6.3.0、qs ≥ 6.17.1、moment ≥ 2.31.0
- [x] 1.2 執行 `npm test`，確認 64 個測試全部通過；執行 `npm audit --omit=dev`，確認 0 個漏洞
- [x] 1.3 單獨 commit 這一步（design D5-1），確認 `git show --stat` 只包含 `package-lock.json`

## 2. 升級 production 依賴的 major 版本

- [x] 2.1 升級 `koa@^3`、`cron@^4`、`winston-daily-rotate-file@^5`，在 `package.json` 新增 `"engines": { "node": ">=20" }`，確認 `npm test` 全部通過
- [x] 2.2 升級 `koa-helmet@^9`，並把 `helmet@^8` 加入 `dependencies`（design D3），確認 `npm ls helmet` 只有一個 8.x，且 `npm test` 通過
- [x] 2.3 升級 `extend2@^4`，把 `app/extend/utils/is.js`、`lib/logger/appLogger.js`、`lib/logger/transport/file.js`、`lib/loader/mixin/config.js`、`lib/class/app_container_class.js` 的引用改成 `const { extend } = require('extend2');`，確認 `npm test` 通過（包含 `is.url` / `is.FQDN` 的 options 合併測試）
- [x] 2.4 補上 2.3 中改到的檔案的檔頭功能說明註解（沒有的才補），確認 `npx eslint app lib` 沒有新增錯誤
- [x] 2.5 新增測試：設定深度合併（只覆寫 `logger.rotate.maxFiles` 時，其他欄位仍保留預設值），確認測試通過
- [x] 2.6 新增測試：反向代理標頭解析（`X-Forwarded-Proto: https, http` → `ctx.protocol === 'https'`；`X-Forwarded-Host: example.com, proxy.local` → `ctx.host === 'example.com'`），確認測試通過
- [x] 2.7 新增測試：無效的 cron 設定會拋出開頭為 `schedule: 錯誤的cron設定` 的錯誤，確認測試通過
- [x] 2.8 在 README 新增「從 0.2.x 升級」章節，寫入 Node ≥ 20、koa 3 的 breaking changes 檢查清單（generator middleware、`ctx.redirect('back')` → `ctx.back()`、http-errors v2），以及 helmet HSTS `max-age` 從 180 天改為 365 天與覆寫方式，確認章節內容涵蓋這些項目
- [x] 2.9 commit（design D5-2），確認 `npm test` 通過

## 3. 路由器改用 `@koa/router@15`

- [x] 3.1 移除 `koa-router`，安裝 `@koa/router@^15`，把 `lib/class/mahudas_class.js` 改成 `require('@koa/router')`；確認 `npm ls koa-router` 沒有結果，`npm ls path-to-regexp` 為 8.x
- [x] 3.2 把 `test/app/router/index.js` 的 `'/get_payload/(.*)'` 改寫成 `'/get_payload/{*rest}'`，確認 `npm test` 通過
- [x] 3.3 依照 `specs/http-routing` 新增路由測試：具名參數、wildcard（`/get_payload/a/b` → `ctx.params.rest === 'a/b'`，`/get_payload` 不由 wildcard 路由處理）、optional 區段 `{/:id}`、陣列路徑共用 handler、`GET /echo` 回 405 且 `Allow` 包含 `POST`；確認全部通過
- [x] 3.4 新增測試：用舊語法 `(.*)`、`:id?` 註冊路由時會拋出錯誤，確認測試通過
- [x] 3.5 補上 `lib/class/mahudas_class.js` 的檔頭功能說明註解（沒有的才補），確認 lint 沒有新增錯誤
- [x] 3.6 在 README 的升級章節新增路由語法對照表（`(.*)` → `{*name}`、`:id?` → `{/:id}`、`*` → `{*name}`，以及 wildcard 參數從 `ctx.params[0]` 改為 `ctx.params.<name>`），確認對照表中的每個範例都被 3.3 的測試涵蓋
- [x] 3.7 commit（design D5-3），確認 `npm test` 通過

## 4. devDependencies 與 CI

- [x] 4.1 升級 `jest@^30`、`supertest@^7`，確認 `npm test` 通過
- [x] 4.2 把 `.github/workflows/pr-test.js.yml` 的矩陣改為 `['20.x', '22.x', '24.x']`，`actions/checkout`、`actions/setup-node` 升到 v4；確認 YAML 語法正確（`npx yaml-lint` 或 `actionlint`）
- [x] 4.3 把 `.github/workflows/npm-publish.yml` 的 `node-version` 改為 22，actions 升到 v4，確認 YAML 語法正確
- [x] 4.4 在本機用 Node 20、22、24（例如 `npx -p node@20 npm test`）分別執行測試，確認全部通過
- [x] 4.5 commit（design D5-4）

## 5. 版本與整合驗證

- [x] 5.1 把 `package.json` 的 `version` 改為 `0.3.0`，並在 README 升級章節註明適用版本；確認 `npm pack --dry-run` 的版本為 0.3.0
- [x] 5.2 執行 `npm audit --omit=dev --audit-level=high`，確認結束代碼為 0
- [x] 5.3 重新跑一次 `trivy fs --scanners vuln .`，確認原報告中的 11 個漏洞都已消失，且 production 依賴沒有 CRITICAL / HIGH 漏洞
- [x] 5.4 用 `npm pack` 產生 tarball，安裝到一個使用新路由語法的測試應用程式中並啟動；確認伺服器正常啟動、路由可正常存取、log 檔案正常輪替
- [x] 5.5 commit（design D5-5）

## Workflow follow-up

- ~~決定是否要從第 1 組的 commit 另外發佈 `0.2.2` 安全修補版~~：已決定不發佈，不再支援 Node 16/18（見 design Open Questions）。
- PR 審核通過並發佈後，archive 這個 change。
- 另開提案處理 ESLint 9+ / flat config 遷移（順便消除 devDependency 中 `glob@7` 的漏洞）。
