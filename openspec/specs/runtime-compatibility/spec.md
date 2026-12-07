# runtime-compatibility Specification

## Purpose

定義 Mahudas 支援的 Node.js 執行環境，以及發佈版本中 production 依賴必須達到的安全基準，讓下游專案能判斷是否可以安裝與升級。

## Requirements

### Requirement: 最低 Node.js 版本
Mahudas SHALL 在套件資訊中宣告支援 Node.js 20 以上，並在 Node.js 20、22、24 上通過完整測試。

#### Scenario: 宣告 engines
- **WHEN** 下游專案查看 Mahudas 的 `package.json`
- **THEN** `engines.node` 宣告為 `>=20`

#### Scenario: 支援版本通過測試
- **WHEN** 在 Node.js 20、22、24 上分別執行 `npm ci` 與 `npm test`
- **THEN** 所有測試都通過

### Requirement: Production 依賴無已知高風險漏洞
每個發佈的 Mahudas 版本，其 production 依賴樹 SHALL 沒有已知 CRITICAL 或 HIGH 等級的漏洞。

#### Scenario: npm audit 檢查
- **WHEN** 在發佈前對 lockfile 執行 `npm audit --omit=dev --audit-level=high`
- **THEN** 指令結束代碼為 0

#### Scenario: Trivy 掃描
- **WHEN** 以 Trivy 掃描專案的 `package-lock.json`
- **THEN** 報告中 production 依賴沒有 CRITICAL 或 HIGH 等級的漏洞

### Requirement: 反向代理標頭解析使用已修補版本
在預設 `proxy: true` 的情況下，負責解析 `X-Forwarded-Host` 與 `X-Forwarded-Proto` 的 HTTP 框架 SHALL 為已修補 CVE-2025-25200 的版本，並正確解析這兩個標頭。

#### Scenario: 已修補版本
- **WHEN** 檢查 lockfile 中安裝的 koa 版本
- **THEN** 版本為 3.x 中不低於所有已知 koa CVE 修補版本的版本（CVE-2026-27959 需 ≥ 3.1.2）

#### Scenario: 反向代理標頭解析
- **WHEN** 請求帶有 `X-Forwarded-Proto: https, http` 與 `X-Forwarded-Host: example.com, proxy.local`
- **THEN** `ctx.protocol` 為 `https`，且 `ctx.host` 為 `example.com`

### Requirement: 既有設定與行為維持相容
升級依賴後，應用程式設定的深度合併（default → 環境設定 → plugin）、logger 檔案輪替設定、helmet 預設設定與 schedule（cron / interval）的行為 SHALL 與升級前一致。

#### Scenario: 設定深度合併
- **WHEN** 環境設定只覆寫 `logger.rotate.maxFiles`
- **THEN** 合併後的 `logger.rotate` 其他欄位仍保留預設值

#### Scenario: Cron schedule 仍可執行
- **WHEN** 應用程式定義一個 `cron` 設定合法、`immediate: true` 的 schedule
- **THEN** 啟動後該 schedule 立即執行一次，之後依 cron 規則觸發

#### Scenario: 無效的 cron 設定
- **WHEN** 應用程式定義一個 cron 字串不合法的 schedule
- **THEN** 載入時拋出開頭為 `schedule: 錯誤的cron設定` 的錯誤
