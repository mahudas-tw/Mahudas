# http-routing Specification

## Purpose

定義 Mahudas 透過 `app.router` 提供給應用程式的路由能力：支援的路由路徑語法、多路徑註冊、middleware 串接，以及不支援的語法要如何回報錯誤。

## Requirements

### Requirement: 具名參數路由
應用程式在 `app/router/index.js` 透過 `app.router` 註冊含具名參數（`:name`）的路由時，系統 SHALL 把符合的請求交給該路由處理，並在 `ctx.params` 提供解析出的參數值。

#### Scenario: 解析具名參數
- **WHEN** 應用程式註冊 `router.get('/users/:id', handler)`，且收到 `GET /users/42`
- **THEN** handler 被呼叫，且 `ctx.params.id` 為 `'42'`

### Requirement: Wildcard 路由語法
系統 SHALL 支援以 `{*name}` 表示「比對其後任意路徑」的 wildcard 參數，比對到的剩餘路徑放在 `ctx.params` 的對應欄位。

#### Scenario: Wildcard 比對多層路徑
- **WHEN** 應用程式註冊 `router.get('/get_payload/{*rest}', handler)`，且收到 `GET /get_payload/a/b`
- **THEN** handler 被呼叫，且 `ctx.params.rest` 為 `'a/b'`

#### Scenario: Wildcard 不比對空路徑
- **WHEN** 應用程式只註冊 `/get_payload/{*rest}`，且收到 `GET /get_payload`
- **THEN** 該路由不處理此請求

### Requirement: Optional 路徑區段語法
系統 SHALL 支援以 `{...}` 包住可省略的路徑區段（例如 `{/:id}`），有沒有該區段的請求都由同一條路由處理。

#### Scenario: 有與沒有 optional 區段
- **WHEN** 應用程式註冊 `router.get('/items{/:id}', handler)`，並分別收到 `GET /items` 與 `GET /items/7`
- **THEN** 兩個請求都由 handler 處理；第二個請求的 `ctx.params.id` 為 `'7'`

### Requirement: 單一路由註冊多個路徑
系統 SHALL 允許以陣列傳入多個路徑，讓同一組 middleware 與 controller 處理所有列出的路徑。

#### Scenario: 陣列路徑共用 handler
- **WHEN** 應用程式註冊 `router.get(['/get_payload', '/get_payload/{*rest}'], middleware, controller)`，並分別收到 `GET /get_payload` 與 `GET /get_payload/x`
- **THEN** 兩個請求都依序經過 middleware 與 controller，並回傳相同格式的回應

### Requirement: 不支援的舊路由語法於啟動時報錯
當路由路徑使用不再支援的語法（未命名正規群組如 `(.*)`、`?` 結尾的 optional 參數如 `:id?`、裸 `*`）時，系統 SHALL 在註冊該路由時拋出錯誤，不得靜默忽略或錯誤比對。

#### Scenario: 未命名群組語法
- **WHEN** 應用程式註冊 `router.get('/get_payload/(.*)', handler)`
- **THEN** 載入路由時拋出錯誤，錯誤訊息指出無法解析的路徑

#### Scenario: Optional 參數舊語法
- **WHEN** 應用程式註冊 `router.get('/items/:id?', handler)`
- **THEN** 載入路由時拋出錯誤

### Requirement: 未符合的方法回應 405
系統 SHALL 對路徑存在但 HTTP method 不符的請求回傳 405，並在 `Allow` header 列出該路徑允許的 method。

#### Scenario: Method 不符
- **WHEN** 只註冊 `router.post('/echo', handler)`，且收到 `GET /echo`
- **THEN** 回應狀態碼為 405，且 `Allow` header 包含 `POST`
