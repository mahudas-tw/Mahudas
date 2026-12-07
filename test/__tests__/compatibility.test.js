/**
 * 相依套件升級後的相容性測試
 * 驗證設定深度合併、反向代理標頭解析與 schedule 的 cron 設定錯誤處理
 */
const request = require('supertest');
const getApp = require('../index');
const ScheduleJob = require('../../lib/class/schedule_job_class');

let app;
beforeAll(async () => {
  app = await getApp();
});
afterAll(async () => {
  await app.close();
});

describe('相容性測試', () => {
  test('設定深度合併：只覆寫 logger.rotate.maxFiles，其他欄位保留預設值', () => {
    expect(app.config.logger.rotate).toEqual({
      datePattern: 'YYYY_MM_DD',
      zippedArchive: true,
      maxSize: '50m',
      maxFiles: '14d',
    });
    expect(app.config.logger.dir).toBe('logs');
  });

  test('反向代理標頭解析', async () => {
    const res = await request(app.server)
      .get('/proxy_info')
      .set('X-Forwarded-Proto', 'https, http')
      .set('X-Forwarded-Host', 'example.com, proxy.local')
      .expect(200);
    expect(res.body).toEqual({ protocol: 'https', host: 'example.com' });
  });

  test('無效的 cron 設定會拋出錯誤', () => {
    expect(() => new ScheduleJob({ cron: 'bad cron' }, () => {}, app))
      .toThrow(/^schedule: 錯誤的cron設定/);
  });
});
