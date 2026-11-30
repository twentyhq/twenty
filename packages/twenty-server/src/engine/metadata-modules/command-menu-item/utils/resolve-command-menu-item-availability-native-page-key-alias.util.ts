import { msg } from '@lingui/core/macro';
import {
  DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS,
  type NativePageKey,
} from 'twenty-shared/types';

import {
  CommandMenuItemException,
  CommandMenuItemExceptionCode,
} from 'src/engine/metadata-modules/command-menu-item/command-menu-item.exception';

// TODO(@thomtrp): remove with the deprecated availabilityCoreObjectName GraphQL alias, along with its resolver calls
export const resolveCommandMenuItemAvailabilityNativePageKeyAlias = <
  TInput extends {
    availabilityNativePageKey?: NativePageKey | null;
    availabilityCoreObjectName?: 'workflow' | null;
  },
>(
  input: TInput,
): Omit<TInput, 'availabilityCoreObjectName'> => {
  const { availabilityCoreObjectName, ...inputWithoutCoreObjectName } = input;

  if (availabilityCoreObjectName === undefined) {
    return inputWithoutCoreObjectName;
  }

  const aliasedNativePageKey =
    availabilityCoreObjectName ===
    DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.coreObjectName
      ? DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.nativePageKey
      : null;

  if (
    inputWithoutCoreObjectName.availabilityNativePageKey !== undefined &&
    inputWithoutCoreObjectName.availabilityNativePageKey !==
      aliasedNativePageKey
  ) {
    throw new CommandMenuItemException(
      'availabilityNativePageKey and availabilityCoreObjectName must match',
      CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
      {
        userFriendlyMessage: msg`availabilityNativePageKey and availabilityCoreObjectName must match. availabilityCoreObjectName is deprecated, use availabilityNativePageKey.`,
      },
    );
  }

  return {
    ...inputWithoutCoreObjectName,
    availabilityNativePageKey: aliasedNativePageKey,
  };
};
