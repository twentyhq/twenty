import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { validateAppKeyValuePairTypeOrThrow } from 'src/engine/core-modules/application/application-key-value/utils/validate-app-key-value-pair-type-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';
import { KeyValuePairType } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';

describe('validateAppKeyValuePairTypeOrThrow', () => {
  it.each([
    KeyValuePairType.USER_VARIABLE,
    KeyValuePairType.FEATURE_FLAG,
    KeyValuePairType.CONFIG_VARIABLE,
  ])('should reject %s, which is not available to applications', (type) => {
    expect(() =>
      validateAppKeyValuePairTypeOrThrow({
        type,
        scope: AppKeyValueScope.WORKSPACE,
        isCallerBoundToUser: false,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.INVALID_INPUT }),
    );
  });

  it.each([AppKeyValueScope.WORKSPACE, AppKeyValueScope.SERVER])(
    'should allow APPLICATION_VARIABLE in the %s scope from a caller bound to a user',
    (scope) => {
      expect(() =>
        validateAppKeyValuePairTypeOrThrow({
          type: KeyValuePairType.APPLICATION_VARIABLE,
          scope,
          isCallerBoundToUser: true,
        }),
      ).not.toThrow();
    },
  );

  it('should allow APPLICATION_PROTECTED_VARIABLE from a caller without a user', () => {
    expect(() =>
      validateAppKeyValuePairTypeOrThrow({
        type: KeyValuePairType.APPLICATION_PROTECTED_VARIABLE,
        scope: AppKeyValueScope.WORKSPACE,
        isCallerBoundToUser: false,
      }),
    ).not.toThrow();
  });

  it('should refuse APPLICATION_PROTECTED_VARIABLE from a caller bound to a user', () => {
    expect(() =>
      validateAppKeyValuePairTypeOrThrow({
        type: KeyValuePairType.APPLICATION_PROTECTED_VARIABLE,
        scope: AppKeyValueScope.WORKSPACE,
        isCallerBoundToUser: true,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.FORBIDDEN }),
    );
  });

  it('should reject APPLICATION_PROTECTED_VARIABLE in the SERVER scope', () => {
    expect(() =>
      validateAppKeyValuePairTypeOrThrow({
        type: KeyValuePairType.APPLICATION_PROTECTED_VARIABLE,
        scope: AppKeyValueScope.SERVER,
        isCallerBoundToUser: false,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.INVALID_INPUT }),
    );
  });
});
