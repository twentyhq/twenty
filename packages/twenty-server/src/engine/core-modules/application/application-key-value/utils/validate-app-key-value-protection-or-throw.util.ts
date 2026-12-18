import { msg } from '@lingui/core/macro';

import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const validateAppKeyValueProtectionOrThrow = ({
  isWritableByLogicFunctionsOnly,
  scope,
  isCallerBoundToUser,
}: {
  isWritableByLogicFunctionsOnly: boolean;
  scope: AppKeyValueScope;
  isCallerBoundToUser: boolean;
}): void => {
  if (!isWritableByLogicFunctionsOnly) {
    return;
  }

  if (scope === AppKeyValueScope.SERVER) {
    throw new ApplicationException(
      'isWritableByLogicFunctionsOnly is not supported for SERVER key-value entries',
      ApplicationExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`isWritableByLogicFunctionsOnly is not supported for SERVER key-value entries.`,
      },
    );
  }

  if (isCallerBoundToUser) {
    throw new ApplicationException(
      'Key-value entries writable by logic functions only cannot be written with an application token bound to a user',
      ApplicationExceptionCode.FORBIDDEN,
      {
        userFriendlyMessage: msg`Key-value entries writable by logic functions only cannot be written with an application token bound to a user.`,
      },
    );
  }
};
