/**
 * 回傳 koa 解析反向代理標頭後的 protocol 與 host，供相容性測試使用
 */
module.exports = (ctx) => {
  ctx.body = {
    protocol: ctx.protocol,
    host: ctx.host,
  };
};
