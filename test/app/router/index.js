module.exports = (app) => {
  const {
    middleware, controller, router,
  } = app;

  router.get(
    ['/get_payload', '/get_payload/{*rest}'],
    middleware.payload,
    controller.getPayload,
  );

  router.post(
    '/echo',
    controller.echo.echoResponse,
  );

  router.post(
    '/logout',
    middleware.payload,
    controller.logout,
  );

  router.get(
    '/proxy_info',
    controller.proxyInfo,
  );

  // 路由語法測試：具名參數、optional 區段、wildcard
  router.get('/users/:id', controller.routeParams);
  router.get('/items{/:id}', controller.routeParams);
  router.get('/wildcard/{*rest}', controller.routeParams);
};
