/**
 * 測試用 application 的 local 環境設定
 * logger.rotate 只覆寫 maxFiles，用來驗證與 config.default 的深度合併
 */
const config = {
  port: 8080,
  static: {
    dir: 'app/publicDir',
  },
  logger: {
    rotate: {
      maxFiles: '14d',
    },
  },
};

module.exports = config;
