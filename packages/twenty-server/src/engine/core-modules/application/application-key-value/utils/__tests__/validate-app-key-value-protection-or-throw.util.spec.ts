import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { validateAppKeyValueProtectionOrThrow } from 'src/engine/core-modules/application/application-key-value/utils/validate-app-key-value-protection-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

describe('validateAppKeyValueProtectionOrThrow', () => {
  it.each([AppKeyValueScope.WORKSPACE, AppKeyValueScope.SERVER])(
    'should allow an unprotected write in the %s scope from a caller bound to a user',
    (scope) => {
      expect(() =>
        validateAppKeyValueProtectionOrThrow({
          isWritableByLogicFunctionsOnly: false,
          scope,
          isCallerBoundToUser: true,
        }),
      ).not.toThrow();
    },
  );

  it('should allow a protected write from a caller without a user', () => {
    expect(() =>
      validateAppKeyValueProtectionOrThrow({
        isWritableByLogicFunctionsOnly: true,
        scope: AppKeyValueScope.WORKSPACE,
        isCallerBoundToUser: false,
      }),
    ).not.toThrow();
  });

  it('should refuse a protected write from a caller bound to a user', () => {
    expect(() =>
      validateAppKeyValueProtectionOrThrow({
        isWritableByLogicFunctionsOnly: true,
        scope: AppKeyValueScope.WORKSPACE,
        isCallerBoundToUser: true,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.FORBIDDEN }),
    );
  });

  it('should reject a protected write in the SERVER scope', () => {
    expect(() =>
      validateAppKeyValueProtectionOrThrow({
        isWritableByLogicFunctionsOnly: true,
        scope: AppKeyValueScope.SERVER,
        isCallerBoundToUser: false,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.INVALID_INPUT }),
    );
  });
});
