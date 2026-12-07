# Proposal

## Why

Trivy 掃描 `package-lock.json` 找到 11 個漏洞，其中 koa 的 CVE-2025-25200（CRITICAL）是解析 `X-Forwarded-Host` / `X-Forwarded-Proto` 時的 ReDoS。Mahudas 預設 `proxy: true`，所以這個漏洞可以從外部直接觸發。另外，多個核心依賴已落後一個以上的 major 版本，`koa-router` 已被標記 deprecated，CI 仍在測試已 EOL 的 Node 16。這次一併修補漏洞並升級依賴，降低日後的漏洞累積。

## What Changes

- 修補 Trivy 報告的全部漏洞：
  - koa 2.14.2 → 3.x：CVE-2025-25200、CVE-2026-27959、CVE-2025-32379、CVE-2025-8129
  - path-to-regexp 6.2.1 → 8.x（隨 `@koa/router` 升級）：CVE-2024-45296
  - qs 6.11.0 → ≥ 6.17.1（transitive）：CVE-2025-15284、CVE-2026-110816、CVE-2026-82417、CVE-2026-2391
  - moment 2.29.4 → ≥ 2.31.0（transitive）：CVE-2026-17495
- **BREAKING** `koa` 2 → 3：移除 generator middleware 支援與 `ctx.redirect('back')`（改用 `ctx.back()`），`http-errors` 升到 v2。下游專案的 middleware 和 controller 可能需要調整。
- **BREAKING** `koa-router@12` 換成 `@koa/router@15`（底層為 path-to-regexp 8），路由語法改變：
  - 不再支援未命名群組 `(.*)`，改寫成 wildcard `{*name}`
  - 不再支援 optional 參數 `:id?`，改寫成 `{/:id}`
  - 不再支援裸 `*`，改寫成 `{*name}`
- **BREAKING** 最低 Node.js 版本改為 20：`package.json` 新增 `engines`，CI 測試矩陣改為 20 / 22 / 24，npm-publish 改用 Node 22。
- 升級其他 production 依賴的 major 版本：`koa-helmet` 7 → 9（`helmet` 8 改為直接依賴）、`cron` 3 → 4、`extend2` 1 → 4（改用 named export）、`winston-daily-rotate-file` 4 → 5。
- 在版本範圍內更新其他依賴：`winston`、`dayjs`、`ms` 等。
- 升級 devDependencies：`jest` 29 → 30、`supertest` 6 → 7。
- Mahudas 套件版本 0.2.1 → 0.3.0，並在 README 記錄遷移說明。

不在這次範圍內：
- `eslint` 8 → 10：`eslint-config-airbnb-base` 不支援 ESLint 9 以上，必須另外規劃遷移到 flat config。只影響 devDependency，等另開提案處理。
- `koa-bodyparser`、`koa-static`：已是最新版，不需要變更。

## Capabilities

### New Capabilities
- `http-routing`：Mahudas 透過 `app.router` 提供給應用程式的路由定義能力，包含支援的路由路徑語法與 middleware 串接方式。
- `runtime-compatibility`：Mahudas 支援的 Node.js 執行環境，以及 production 依賴的安全基準。

### Modified Capabilities
（無，目前 `openspec/specs/` 中沒有既有 spec）

## Impact

- **程式碼**
  - `lib/class/mahudas_class.js`：`koa-router` 改為 `@koa/router`
  - `app/extend/utils/is.js`、`lib/logger/appLogger.js`、`lib/logger/transport/file.js`、`lib/loader/mixin/config.js`、`lib/class/app_container_class.js`：`extend2` 的引用方式
  - `lib/class/schedule_job_class.js`：使用 `cron` 的 `CronJob.from`，實測 v4 相容
  - `config/config.default.js`：koa-helmet 的設定，實測 v9 相容
- **測試**：`test/app/router/index.js` 的路由語法，並新增 wildcard 路由的測試案例。
- **依賴**：`package.json`、`package-lock.json`
- **CI**：`.github/workflows/pr-test.js.yml`、`.github/workflows/npm-publish.yml`
- **下游專案**：Node.js 必須 ≥ 20，路由語法要遷移，並檢查是否用到 koa 3 移除的 API。
- **已驗證**：在專案副本中套用全部升級後，64 個測試全部通過，`npm audit --omit=dev` 為 0 個漏洞。
