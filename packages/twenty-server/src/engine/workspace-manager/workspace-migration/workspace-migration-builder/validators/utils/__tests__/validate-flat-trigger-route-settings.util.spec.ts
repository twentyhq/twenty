import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';

import { validateFlatTriggerRouteSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-route-settings.util';

const ROUTE_SETTINGS = {
  path: '/orders/:id',
  httpMethods: [HTTPMethod.POST],
  isAuthRequired: true,
  forwardedRequestHeaders: ['x-signature'],
};

describe('validateFlatTriggerRouteSettings', () => {
  it('should accept a route called at a path', () => {
    expect(
      validateFlatTriggerRouteSettings({ universalSettings: ROUTE_SETTINGS }),
    ).toEqual([]);
  });

  it('should accept a route without a path, answering several methods', () => {
    expect(
      validateFlatTriggerRouteSettings({
        universalSettings: {
          httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
          isAuthRequired: false,
        },
      }),
    ).toEqual([]);
  });

  it.each(['', 'orders', '/orders/:', '/orders/{id'])(
    'should reject the path "%s", which no request matches',
    (path) => {
      expect(
        validateFlatTriggerRouteSettings({
          universalSettings: { ...ROUTE_SETTINGS, path },
        }),
      ).toHaveLength(1);
    },
  );

  it('should reject a route that answers no method', () => {
    expect(
      validateFlatTriggerRouteSettings({
        universalSettings: { ...ROUTE_SETTINGS, httpMethods: [] },
      }),
    ).toHaveLength(1);
  });

  it('should reject each stored value of another type', () => {
    const storedSettings: UniversalTriggerSettings<'ROUTE'> = JSON.parse(
      '{"path":7,"httpMethods":["TRACE"],"isAuthRequired":"yes","forwardedRequestHeaders":[1]}',
    );

    expect(
      validateFlatTriggerRouteSettings({ universalSettings: storedSettings }),
    ).toHaveLength(4);
  });
});
