import { HTTPMethod } from 'twenty-shared/types';

import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { validateLogicFunctionHttpRouteRateLimit } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-logic-function-http-route-rate-limit.util';

const buildHttpRouteTriggerSettings = (rateLimit: unknown) =>
  ({
    path: '/widget/messages',
    httpMethod: HTTPMethod.POST,
    isAuthRequired: false,
    rateLimit,
  }) as NonNullable<
    Parameters<
      typeof validateLogicFunctionHttpRouteRateLimit
    >[0]['httpRouteTriggerSettings']
  >;

describe('validateLogicFunctionHttpRouteRateLimit', () => {
  it.each([undefined, null])(
    'accepts http route trigger settings that are %s',
    (httpRouteTriggerSettings) => {
      expect(
        validateLogicFunctionHttpRouteRateLimit({ httpRouteTriggerSettings }),
      ).toEqual([]);
    },
  );

  it.each([
    undefined,
    { limit: 1, windowSeconds: 1 },
    { limit: 30, windowSeconds: 3600 },
  ])('accepts a rateLimit of %j', (rateLimit) => {
    expect(
      validateLogicFunctionHttpRouteRateLimit({
        httpRouteTriggerSettings: buildHttpRouteTriggerSettings(rateLimit),
      }),
    ).toEqual([]);
  });

  it.each([
    { limit: 0, windowSeconds: 60 },
    { limit: 1.5, windowSeconds: 60 },
    { limit: 30, windowSeconds: 3601 },
    { limit: 30 },
    'ten per second',
  ])('rejects a rateLimit of %j', (rateLimit) => {
    const errors = validateLogicFunctionHttpRouteRateLimit({
      httpRouteTriggerSettings: buildHttpRouteTriggerSettings(rateLimit),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
    );
  });
});
