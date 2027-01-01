import { deriveLegacyLogicFunctionRouteTriggerSettings } from 'src/database/commands/upgrade-version-command/2-76/utils/derive-legacy-route-trigger-settings.util';

describe('deriveLegacyLogicFunctionRouteTriggerSettings', () => {
  it('keeps the path, lists the method and the forwarded headers', () => {
    expect(
      deriveLegacyLogicFunctionRouteTriggerSettings({
        path: '/orders/:id',
        httpMethod: 'POST',
        isAuthRequired: true,
        forwardedRequestHeaders: ['x-signature'],
      }),
    ).toEqual({
      path: '/orders/:id',
      httpMethods: ['POST'],
      isAuthRequired: true,
      forwardedRequestHeaders: ['x-signature'],
    });
  });

  it.each([
    [undefined, false],
    [null, false],
    [false, false],
    [true, true],
    ['yes', true],
  ])(
    'reads isAuthRequired %j as the route service does: %j',
    (isAuthRequired, expectedIsAuthRequired) => {
      expect(
        deriveLegacyLogicFunctionRouteTriggerSettings({
          path: '/orders',
          httpMethod: 'GET',
          isAuthRequired,
          forwardedRequestHeaders: null,
        }),
      ).toEqual({
        path: '/orders',
        httpMethods: ['GET'],
        isAuthRequired: expectedIsAuthRequired,
      });
    },
  );

  it.each([
    { httpMethod: 'GET' },
    { path: null, httpMethod: 'GET' },
    { path: 'orders', httpMethod: 'GET' },
    { path: '/orders/:', httpMethod: 'GET' },
    { path: '/orders' },
    { path: '/orders', httpMethod: 'get' },
    { path: '/orders', httpMethod: 'GET', forwardedRequestHeaders: 'x-a' },
    { path: '/orders', httpMethod: 'GET', forwardedRequestHeaders: [1] },
  ])('derives nothing from %j, which no request can match', (settings) => {
    expect(
      deriveLegacyLogicFunctionRouteTriggerSettings(settings),
    ).toBeUndefined();
  });
});
