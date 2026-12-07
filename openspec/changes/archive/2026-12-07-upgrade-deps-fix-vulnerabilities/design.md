# Design

## Context

- 動機與範圍見 proposal.md；需要滿足的行為見 `specs/http-routing` 與 `specs/runtime-compatibility`。
- Mahudas 是會發佈到 npm 的框架。下游專案在 `app/router/index.js` 直接呼叫 `app.router.get(...)`，middleware 和 controller 也直接操作 koa 的 `ctx`。所以路由器與 koa 的行為變更都會直接影響下游。
- 有漏洞的套件裡，只有 koa 是直接依賴；path-to-regexp、qs、moment 都是間接依賴。
- 撰寫提案時已在專案副本（scratchpad）實際套用全部升級並跑測試，下列決策都以實測結果為依據：
  - 只執行 `npm update`：64/64 通過，Trivy 列出的 11 個漏洞全部修掉
  - 加上全部 major 升級：只有 extend2 4 造成測試失敗（`extend is not a function`），改用 named export 後 64/64 通過
  - `npm audit --omit=dev`：0 個漏洞

## Goals / Non-Goals

**Goals:**
- 修補漏洞的變更和 major 升級分成不同 commit，出問題時可以只 revert major 升級，保留漏洞修補。
- 下游專案的遷移成本要明確、可以照著做：README 要提供路由語法對照表與 koa 3 的檢查清單。

**Non-Goals:**
- 不做 ESLint flat config 的遷移（另開提案）。
- 不修正原本就存在的 lint 錯誤（`test/app/schedule/*.js` 的 `no-unused-vars` / `no-empty-function`），也不處理 `index.js` 中尚未 commit 的除錯程式碼。
- 不為了維持舊路由語法而自行實作相容層。

## Decisions

### D1：路由器改用 `@koa/router@15`，不維持舊語法
- 選擇：直接換成 `@koa/router@^15`，同時更新測試專案的路由與文件。
- 理由：`koa-router` 已 deprecated，之後不會再收到修補。15 是目前維護中的主線，path-to-regexp 8 也從語法層面移除了會造成 ReDoS 的寫法。
- 考慮過的替代方案：
  - `@koa/router@13.1.1`：仍使用 path-to-regexp 6.3，語法不變，但已不是主線，之後還要再遷移一次。
  - 自行把舊語法轉譯成新語法：`(.*)` 這類正規表示式群組無法一對一轉譯，而且容易造成靜默的比對錯誤，違反 spec「不支援的舊語法於啟動時報錯」。
- 已實測：舊語法在註冊時就會拋錯（錯誤訊息含 `visit https://git.new/pathToRegexpError`），不會造成靜默的錯誤比對。

### D2：`extend2` 改用 named export
- 選擇：5 處引用都改成 `const { extend } = require('extend2');`。
- 理由：v4 改成 ESM / CJS 雙模組，CJS 的匯出是 `{ extend, default }`。實測深度合併的行為不變（設定合併、`is.url` / `is.FQDN` 的 options 合併測試都通過）。
- 替代方案：維持 extend2 1.x。但 1.x 已停止維護，改動成本也很低，所以不採用。

### D3：`helmet` 列為直接依賴
- 選擇：`koa-helmet@9` 把 `helmet` 改成 peerDependency（`^6 || ^7 || ^8`），所以在 `dependencies` 明確加入 `helmet@^8`。
- 理由：不依賴 npm 自動安裝 peer 的行為，下游用其他套件管理工具（pnpm / yarn）安裝時也不會缺少 helmet。
- `config/config.default.js` 中 helmet 的設定鍵（`contentSecurityPolicy`、`referrerPolicy`、`crossOriginEmbedderPolicy`）在 helmet 8 中仍然有效，不需要修改。

### D4：Node.js ≥ 20
- 選擇：`engines.node` 設為 `>=20`；CI 矩陣改為 20.x / 22.x / 24.x；npm-publish 改用 22。
- 理由：koa 3、cron 4、extend2 4、koa-helmet 9、jest 30 都要求 Node ≥ 18，`@koa/router@15` 要求 ≥ 20。Node 16、18 都已 EOL。
- 同時把 `actions/setup-node`、`actions/checkout` 從 v3 升到 v4，因為 v3 使用的 Node 16 runner 已被 GitHub 棄用。

### D5：分階段 commit
1. 只執行 `npm update` 更新 lockfile（修補漏洞，不含 breaking change）
2. 升級 production 依賴的 major 版本，加上對應的程式修改（extend2、helmet）
3. 換成 `@koa/router`，加上路由語法遷移與測試
4. 升級 devDependencies（jest、supertest），更新 CI
5. 更新文件與版本號（0.3.0）

## Risks / Trade-offs

- [下游專案的路由在升級後啟動就失敗] → 這是刻意的 fail-fast 行為。README 提供舊語法對照新語法的表格，並以 0.3.0 發佈，避免 `^0.2.x` 的使用者自動升級到這版。
- [下游 middleware 用到 koa 3 移除的 API（generator middleware、`ctx.redirect('back')`），或依賴 http-errors v1 的行為] → README 列出 koa 3 的 breaking changes 檢查清單。
- [helmet 從 6.2 升到 8.x 會改變回應 header] → 已用目前的預設設定實測，唯一差異是 `Strict-Transport-Security` 的 `max-age` 從 15552000（180 天）改為 31536000（365 天）。這點寫進 README；需要舊值的專案可以在 `coreMiddleware.helmet.config.strictTransportSecurity` 覆寫。
- [cron 4 對無效 cron 字串的錯誤訊息改變（例如 `Unknown alias: bad`）] → Mahudas 已用 `schedule: 錯誤的cron設定:` 前綴包裝錯誤，外部可觀察的格式不變。
- [Wildcard 參數值的形式改變：`{*rest}` 取得的是 `'a/b'`，舊語法 `(.*)` 則放在 `ctx.params[0]`] → 寫進 README 的遷移對照表。
- [`winston-daily-rotate-file@5` 仍依賴 `file-stream-rotator@0.6.x` → `moment`] → moment 已經透過 lockfile 更新到 2.31.0；日後 moment 再出漏洞時，可以用 `overrides` 強制更新。
- [eslint 8 仍會帶入有漏洞的 `glob@7`] → 只影響 devDependency，不會進到發佈的套件；在另開的 ESLint 遷移提案中處理。

## Migration Plan

- 發佈：完成後把版本升到 0.3.0，以 GitHub Release 觸發 npm-publish。
- 下游專案升級的步驟寫在 README 的「從 0.2.x 升級」章節：確認 Node ≥ 20 → 改寫路由語法 → 檢查 koa 3 的 breaking changes → 跑測試。
- 回滾：下游專案把依賴固定回 `0.2.x` 即可。repo 內可以只 revert D5 第 2～5 步的 commit，保留第 1 步的漏洞修補。

## Open Questions

- ~~要不要從 D5 第 1 步另外發佈 `0.2.2` 安全修補版，讓還留在 Node 16/18 的下游專案也能修補漏洞？~~ **已決定：不發佈。** 不再支援 Node 16/18，下游專案直接升級到 0.3.0。
