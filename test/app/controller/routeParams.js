/**
 * 回傳 router 解析出的路由參數，供路由語法測試使用
 */
module.exports = (ctx) => {
  ctx.body = { params: ctx.params };
};
