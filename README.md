# 2022_08_Mahudas

## 從 0.2.x 升級到 0.3.0

0.3.0 修補了相依套件的安全性漏洞，並把核心套件升到新的 major 版本，其中包含 breaking change。從 0.2.x 升級前請逐項確認以下內容。

### Node.js 版本

最低支援版本改為 **Node.js 20**（`engines.node: ">=20"`），CI 會在 Node.js 20、22、24 上測試。

### koa 2 → 3

Mahudas 繼承自 koa，middleware 與 controller 收到的 `ctx` 都是 koa 3 的 context。請檢查專案中是否用到以下寫法：

| 項目 | koa 2（舊） | koa 3（新） |
|---|---|---|
| Generator middleware | `app.use(convert(function* (next) { ... }))` | 改用 `async (ctx, next) => { ... }` |
| 回到上一頁 | `ctx.redirect('back')` | `ctx.back()`（可傳入備用網址：`ctx.back('/')`） |
| `ctx.throw()` | `ctx.throw(status, message, properties)` | `ctx.throw(status, error, properties)`（http-errors v2） |
| 解析 querystring | Node 的 `querystring` 模組 | `URLSearchParams`，`user[]`、`items[0]` 這類 key 的解析結果可能不同 |

完整說明請參考 koa 官方的 [Migrating from Koa v2.x to v3.x](https://github.com/koajs/koa/blob/master/docs/migration-v2-to-v3.md)。

### 路由：koa-router → @koa/router 15

`app.router` 改用官方維護的 `@koa/router@15`（底層是 path-to-regexp 8），路由路徑的語法有變。**舊語法在 `app/router/index.js` 註冊時就會拋出錯誤**（錯誤訊息包含 `pathToRegexpError`），不會被默默略過，所以升級後只要服務能正常啟動，就代表路由語法都已改寫完成。

| 用途 | 舊寫法 | 新寫法 |
|---|---|---|
| 比對其後任意路徑 | `/get_payload/(.*)` | `/get_payload/{*rest}` |
| 裸 wildcard | `/files/*` | `/files/{*path}` |
| 可省略的參數 | `/items/:id?` | `/items{/:id}` |
| 取得 wildcard 比對到的內容 | `ctx.params[0]` | `ctx.params.rest`（以 `{*name}` 中的名稱為 key，值為字串，例如 `'a/b'`） |

注意事項：

- `{*name}` 至少要比對到一個字元，`/get_payload/{*rest}` 不會處理 `/get_payload`。需要同時處理兩者時，可以用陣列註冊多個路徑：

  ```js
  router.get(['/get_payload', '/get_payload/{*rest}'], middleware.payload, controller.getPayload);
  ```

- 具名參數 `:id` 的寫法不變。

完整語法請參考 [path-to-regexp 的說明](https://github.com/pillarjs/path-to-regexp#readme)。

### helmet 回應標頭

`koa-helmet` 升到 9、`helmet` 升到 8 之後，在預設設定下，回應標頭唯一的差異是 `Strict-Transport-Security` 的 `max-age`：從 15552000（180 天）改為 31536000（365 天）。

需要維持舊值的話，可以在專案的 config 中覆寫：

```js
// config/config.default.js
module.exports = {
  coreMiddleware: {
    helmet: {
      config: {
        strictTransportSecurity: { maxAge: 15552000, includeSubDomains: true },
      },
    },
  },
};
```
