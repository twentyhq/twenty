import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { assertCallerCanWriteAppKeyValueScopeOrThrow } from 'src/engine/core-modules/application/application-key-value/utils/assert-caller-can-write-app-key-value-scope-or-throw.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

describe('assertCallerCanWriteAppKeyValueScopeOrThrow', () => {
  it('should refuse a WORKSPACE_PROTECTED write from a caller bound to a user', () => {
    expect(() =>
      assertCallerCanWriteAppKeyValueScopeOrThrow({
        scope: AppKeyValueScope.WORKSPACE_PROTECTED,
        isCallerBoundToUser: true,
      }),
    ).toThrow(
      expect.objectContaining({ code: ApplicationExceptionCode.FORBIDDEN }),
    );
  });

  it('should allow a WORKSPACE_PROTECTED write from a caller without a user', () => {
    expect(() =>
      assertCallerCanWriteAppKeyValueScopeOrThrow({
        scope: AppKeyValueScope.WORKSPACE_PROTECTED,
        isCallerBoundToUser: false,
      }),
    ).not.toThrow();
  });

  it.each([AppKeyValueScope.WORKSPACE, AppKeyValueScope.SERVER])(
    'should allow a %s write from a caller bound to a user',
    (scope) => {
      expect(() =>
        assertCallerCanWriteAppKeyValueScopeOrThrow({
          scope,
          isCallerBoundToUser: true,
        }),
      ).not.toThrow();
    },
  );
});
