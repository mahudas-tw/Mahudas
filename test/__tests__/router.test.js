/**
 * 路由語法測試
 * 驗證 app.router 支援的路由寫法，以及不再支援的舊語法會在註冊時拋出錯誤
 */
const request = require('supertest');
const getApp = require('../index');

let app;
beforeAll(async () => {
  app = await getApp();
});
afterAll(async () => {
  await app.close();
});

describe('路由語法', () => {
  test('具名參數', async () => {
    const res = await request(app.server)
      .get('/users/42')
      .expect(200);
    expect(res.body.params).toEqual({ id: '42' });
  });

  test('wildcard 比對多層路徑', async () => {
    const res = await request(app.server)
      .get('/wildcard/a/b')
      .expect(200);
    expect(res.body.params.rest).toBe('a/b');
  });

  test('wildcard 不比對空路徑', async () => {
    await request(app.server)
      .get('/wildcard')
      .expect(404);
  });

  test('optional 區段：有與沒有都由同一條路由處理', async () => {
    const withoutId = await request(app.server)
      .get('/items')
      .expect(200);
    expect(withoutId.body.params.id).toBeUndefined();

    const withId = await request(app.server)
      .get('/items/7')
      .expect(200);
    expect(withId.body.params.id).toBe('7');
  });

  test('陣列路徑共用 middleware 與 controller', async () => {
    const paths = ['/get_payload', '/get_payload/x', '/get_payload/a/b'];
    const results = await Promise.all(paths.map((p) => request(app.server).get(p).expect(200)));
    results.forEach((res) => {
      expect(res.body.email).toBe('mahudas@test.com');
    });
  });

  test.each([
    ['未命名群組', '/get_payload/(.*)'],
    ['optional 參數舊語法', '/items/:id?'],
    ['裸 *', '/files/*'],
  ])('不支援的舊語法於註冊時拋出錯誤：%s', (_, path) => {
    // 使用與 app.router 相同的 Router 類別建立新實例，避免影響共用的 app
    const router = new app.router.constructor();
    expect(() => router.get(path, () => {})).toThrow(/pathToRegexpError/);
  });

  test('method 不符時回應 405 並附上 Allow', async () => {
    const res = await request(app.server)
      .get('/echo')
      .expect(405);
    expect(res.headers.allow).toContain('POST');
  });
});
