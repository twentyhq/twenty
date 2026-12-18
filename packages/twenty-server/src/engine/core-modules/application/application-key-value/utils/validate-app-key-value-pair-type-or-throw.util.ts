import { APP_KEY_VALUE_PAIR_TYPES } from 'src/engine/core-modules/application/application-key-value/constants/app-key-value-pair-types.constant';
import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { KeyValuePairType } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';

export const validateAppKeyValuePairTypeOrThrow = ({
  type,
  scope,
  isCallerBoundToUser,
}: {
  type: KeyValuePairType;
  scope: AppKeyValueScope;
  isCallerBoundToUser: boolean;
}): void => {
  if (!APP_KEY_VALUE_PAIR_TYPES.includes(type)) {
    throw new ApplicationException(
      `Key-value pair type "${type}" is not available to applications`,
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  if (type !== KeyValuePairType.APPLICATION_PROTECTED_VARIABLE) {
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
      'APPLICATION_PROTECTED_VARIABLE entries can only be written with an application token that is not bound to a user',
      ApplicationExceptionCode.FORBIDDEN,
    );
  }
};
