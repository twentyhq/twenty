import { LogicFunctionExceptionCode } from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { validateLogicFunctionForwardedRequestHeaders } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-logic-function-forwarded-request-headers.util';

const buildServerRouteTriggerSettings = (forwardedRequestHeaders: unknown) => ({
  forwardedRequestHeaders: forwardedRequestHeaders as string[],
});

describe('validateLogicFunctionForwardedRequestHeaders', () => {
  it('should return no error when no route trigger is set', () => {
    expect(validateLogicFunctionForwardedRequestHeaders({})).toEqual([]);
    expect(
      validateLogicFunctionForwardedRequestHeaders({
        serverRouteTriggerSettings: null,
      }),
    ).toEqual([]);
  });

  it('should return no error when forwardedRequestHeaders is absent', () => {
    expect(
      validateLogicFunctionForwardedRequestHeaders({
        serverRouteTriggerSettings: buildServerRouteTriggerSettings(null),
      }),
    ).toEqual([]);
  });

  it('should return no error for non-credential headers', () => {
    expect(
      validateLogicFunctionForwardedRequestHeaders({
        serverRouteTriggerSettings: buildServerRouteTriggerSettings([
          'x-hub-signature',
          'content-type',
          'webhook-signature',
        ]),
      }),
    ).toEqual([]);
  });

  it('should return an error when a server route forwards cookie or proxy-authorization', () => {
    const errors = validateLogicFunctionForwardedRequestHeaders({
      serverRouteTriggerSettings: buildServerRouteTriggerSettings([
        'authorization',
        'cookie',
        'proxy-authorization',
      ]),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe(
      'forwardedRequestHeaders cannot include credential headers: cookie, proxy-authorization',
    );
  });

  it('should match credential headers case-insensitively', () => {
    const errors = validateLogicFunctionForwardedRequestHeaders({
      serverRouteTriggerSettings: buildServerRouteTriggerSettings([
        'Cookie',
        'PROXY-AUTHORIZATION',
      ]),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('Cookie, PROXY-AUTHORIZATION');
  });

  it.each([
    ['a string', 'authorization'],
    ['an object', { 0: 'authorization' }],
    ['an array with a null entry', [null]],
    ['an array with a nested array', [['authorization']]],
    ['an array with a number', [42]],
  ])(
    'should return an error without throwing when forwardedRequestHeaders is %s',
    (_, forwardedRequestHeaders) => {
      const validate = () =>
        validateLogicFunctionForwardedRequestHeaders({
          serverRouteTriggerSettings: buildServerRouteTriggerSettings(
            forwardedRequestHeaders,
          ),
        });

      expect(validate).not.toThrow();

      const errors = validate();

      expect(errors).toHaveLength(1);
      expect(errors[0].code).toBe(
        LogicFunctionExceptionCode.INVALID_LOGIC_FUNCTION_INPUT,
      );
      expect(errors[0].message).toBe(
        'forwardedRequestHeaders must be an array of strings',
      );
    },
  );

  it('should validate the server route shape too', () => {
    const errors = validateLogicFunctionForwardedRequestHeaders({
      serverRouteTriggerSettings:
        buildServerRouteTriggerSettings('authorization'),
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe(
      'forwardedRequestHeaders must be an array of strings',
    );
  });

  it('should return an error when a route forwards the identity assertion header', () => {
    const errors = validateLogicFunctionForwardedRequestHeaders({
      serverRouteTriggerSettings: buildServerRouteTriggerSettings([
        'CF-Access-Jwt-Assertion',
      ]),
      identityAssertionHeaderName: 'Cf-Access-Jwt-Assertion',
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe(
      'forwardedRequestHeaders cannot include credential headers: CF-Access-Jwt-Assertion',
    );
  });

  it('should accept that header when no identity assertion header is configured', () => {
    expect(
      validateLogicFunctionForwardedRequestHeaders({
        serverRouteTriggerSettings: buildServerRouteTriggerSettings([
          'cf-access-jwt-assertion',
        ]),
      }),
    ).toEqual([]);
  });
});
