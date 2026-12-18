import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const validateAppKeyValueProtectionOrThrow = ({
  isProtected,
  scope,
  isCallerBoundToUser,
}: {
  isProtected: boolean;
  scope: AppKeyValueScope;
  isCallerBoundToUser: boolean;
}): void => {
  if (!isProtected) {
    return;
  }

  if (scope === AppKeyValueScope.SERVER) {
    throw new ApplicationException(
      'SERVER key-value entries cannot be protected',
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  if (isCallerBoundToUser) {
    throw new ApplicationException(
      'Protected key-value entries can only be written with an application token that is not bound to a user',
      ApplicationExceptionCode.FORBIDDEN,
    );
  }
};
