import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';

import { validateFlatTriggerRouteSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-settings.util';

const ROUTE_SETTINGS = {
  path: '/orders/:id',
  httpMethods: [HTTPMethod.POST],
  isAuthRequired: true,
  forwardedRequestHeaders: ['x-signature'],
};

const validate = (universalSettings: UniversalTriggerSettings<'ROUTE'>) =>
  validateFlatTriggerRouteSettings({
    universalSettings,
    identityAssertionHeaderName: 'Cf-Access-Jwt-Assertion',
  });

describe('validateFlatTriggerRouteSettings', () => {
  it('should accept a route called at a path', () => {
    expect(validate(ROUTE_SETTINGS)).toEqual([]);
  });

  it('should accept a route without a path, answering several methods', () => {
    expect(
      validate({
        httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
        isAuthRequired: false,
      }),
    ).toEqual([]);
  });

  it.each(['', 'orders', '/orders/:', '/orders/{id'])(
    'should reject the path "%s", which no request matches',
    (path) => {
      expect(validate({ ...ROUTE_SETTINGS, path })).toHaveLength(1);
    },
  );

  it('should reject a route that answers no method', () => {
    expect(validate({ ...ROUTE_SETTINGS, httpMethods: [] })).toHaveLength(1);
  });

  it('should reject each stored value of another type', () => {
    const storedSettings: UniversalTriggerSettings<'ROUTE'> = JSON.parse(
      '{"path":7,"httpMethods":["TRACE"],"isAuthRequired":"yes","forwardedRequestHeaders":[1]}',
    );

    expect(validate(storedSettings)).toHaveLength(4);
  });

  it.each(['authorization', 'Cookie', 'cf-access-jwt-assertion'])(
    'should reject forwarding the credential header %s',
    (headerName) => {
      expect(
        validate({ ...ROUTE_SETTINGS, forwardedRequestHeaders: [headerName] }),
      ).toEqual([
        expect.objectContaining({
          message: `Route trigger forwardedRequestHeaders cannot include credential headers: ${headerName}`,
        }),
      ]);
    },
  );
});
