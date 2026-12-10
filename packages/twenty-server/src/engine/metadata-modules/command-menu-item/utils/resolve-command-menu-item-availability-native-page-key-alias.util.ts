import { msg } from '@lingui/core/macro';
import {
  DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS,
  type NativePageKey,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  CommandMenuItemException,
  CommandMenuItemExceptionCode,
} from 'src/engine/metadata-modules/command-menu-item/command-menu-item.exception';

// TODO(@thomtrp): remove with the deprecated availabilityCoreObjectName GraphQL alias, along with its resolver calls
export const resolveCommandMenuItemAvailabilityNativePageKeyAlias = <
  TInput extends {
    availabilityNativePageKey?: NativePageKey | null;
    availabilityCoreObjectName?: string | null;
  },
>(
  input: TInput,
): Omit<TInput, 'availabilityCoreObjectName'> => {
  const { availabilityCoreObjectName, ...inputWithoutCoreObjectName } = input;

  if (availabilityCoreObjectName === undefined) {
    return inputWithoutCoreObjectName;
  }

  if (
    isDefined(availabilityCoreObjectName) &&
    availabilityCoreObjectName !==
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.coreObjectName
  ) {
    throw new CommandMenuItemException(
      `Unknown availabilityCoreObjectName ${availabilityCoreObjectName}`,
      CommandMenuItemExceptionCode.INVALID_COMMAND_MENU_ITEM_INPUT,
      {
        userFriendlyMessage: msg`Unknown availabilityCoreObjectName. It is deprecated, use availabilityNativePageKey.`,
      },
    );
  }

  const aliasedNativePageKey = isDefined(availabilityCoreObjectName)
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
