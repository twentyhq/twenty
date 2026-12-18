import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const assertCallerCanWriteAppKeyValueScopeOrThrow = ({
  scope,
  isCallerBoundToUser,
}: {
  scope: AppKeyValueScope;
  isCallerBoundToUser: boolean;
}): void => {
  if (scope !== AppKeyValueScope.WORKSPACE_PROTECTED || !isCallerBoundToUser) {
    return;
  }

  throw new ApplicationException(
    'WORKSPACE_PROTECTED key-value entries can only be written with an application token that is not bound to a user',
    ApplicationExceptionCode.FORBIDDEN,
  );
};
