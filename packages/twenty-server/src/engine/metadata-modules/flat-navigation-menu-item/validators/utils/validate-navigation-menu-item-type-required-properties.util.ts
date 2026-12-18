import { type MessageDescriptor } from '@lingui/core';
import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import {
  type AssertUnreachable,
  NavigationMenuItemType,
} from 'twenty-shared/types';
import {
  isBuiltInSectionKey,
  isDefined,
  isSafeInternalPath,
  isNativePageKey,
  isValidUrl,
  isValidUuid,
} from 'twenty-shared/utils';

import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-max.constant';
import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-min.constant';
import { NavigationMenuItemExceptionCode } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { STANDARD_NAVIGATION_MENU_ITEMS } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-navigation-menu-item.constant';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type NavigationMenuItemValidationError =
  FlatEntityValidationError<NavigationMenuItemExceptionCode>;

const buildInvalidInputError = (
  message: string,
  userFriendlyMessage: MessageDescriptor,
): NavigationMenuItemValidationError => ({
  code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
  message,
  userFriendlyMessage,
});

const validateUuidProperty = ({
  value,
  message,
  userFriendlyMessage,
}: {
  value: string | null | undefined;
  message: string;
  userFriendlyMessage: MessageDescriptor;
}): NavigationMenuItemValidationError[] =>
  isDefined(value) && isValidUuid(value)
    ? []
    : [buildInvalidInputError(message, userFriendlyMessage)];

const validateRequiredName = ({
  name,
  message,
  userFriendlyMessage,
}: {
  name: string | null | undefined;
  message: string;
  userFriendlyMessage: MessageDescriptor;
}): NavigationMenuItemValidationError[] =>
  isNonEmptyString(name?.trim())
    ? []
    : [buildInvalidInputError(message, userFriendlyMessage)];

export const validateNavigationMenuItemTypeRequiredProperties = ({
  flatNavigationMenuItem,
}: {
  flatNavigationMenuItem: UniversalFlatNavigationMenuItem;
}): NavigationMenuItemValidationError[] => {
  const {
    type,
    name,
    link,
    targetRecordId,
    targetObjectMetadataUniversalIdentifier,
    viewUniversalIdentifier,
    pageLayoutUniversalIdentifier,
    agentChatChannelUniversalIdentifier,
    nativePageKey,
    builtInSectionKey,
    visibleItemLimit,
    workflowUniversalIdentifier,
    agentUniversalIdentifier,
  } = flatNavigationMenuItem;

  if (!isDefined(type)) {
    return [
      buildInvalidInputError(
        t`Navigation menu item type is required`,
        msg`Navigation menu item type is required`,
      ),
    ];
  }

  if (isDefined(builtInSectionKey) && type !== NavigationMenuItemType.SECTION) {
    return [
      buildInvalidInputError(
        t`A builtInSectionKey is only allowed on SECTION type`,
        msg`A builtInSectionKey is only allowed on SECTION type`,
      ),
    ];
  }

  if (isDefined(visibleItemLimit) && type !== NavigationMenuItemType.SECTION) {
    return [
      buildInvalidInputError(
        t`A visibleItemLimit is only allowed on SECTION type`,
        msg`A visibleItemLimit is only allowed on SECTION type`,
      ),
    ];
  }

  if (
    isDefined(visibleItemLimit) &&
    (!Number.isInteger(visibleItemLimit) ||
      visibleItemLimit < NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN ||
      visibleItemLimit > NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX)
  ) {
    return [
      buildInvalidInputError(
        t`A visibleItemLimit must be an integer between ${NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN} and ${NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX}`,
        msg`A visibleItemLimit must be an integer between ${NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN} and ${NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX}`,
      ),
    ];
  }

  switch (type) {
    case NavigationMenuItemType.FOLDER: {
      return validateRequiredName({
        name,
        message: t`A name is required for FOLDER type`,
        userFriendlyMessage: msg`A name is required for FOLDER type`,
      });
    }
    case NavigationMenuItemType.TAB: {
      return validateRequiredName({
        name,
        message: t`A name is required for TAB type`,
        userFriendlyMessage: msg`A name is required for TAB type`,
      });
    }
    case NavigationMenuItemType.SECTION: {
      if (isDefined(builtInSectionKey)) {
        const legacyFavoriteChats =
          STANDARD_NAVIGATION_MENU_ITEMS.chatsTabFavoriteChats;
        const isLegacyFavoriteChatsSection =
          builtInSectionKey === legacyFavoriteChats.builtInSectionKey &&
          flatNavigationMenuItem.universalIdentifier ===
            legacyFavoriteChats.universalIdentifier &&
          flatNavigationMenuItem.applicationUniversalIdentifier ===
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER;

        return isBuiltInSectionKey(builtInSectionKey) ||
          isLegacyFavoriteChatsSection
          ? []
          : [
              buildInvalidInputError(
                t`A valid builtInSectionKey is required for a built-in SECTION`,
                msg`A valid builtInSectionKey is required for a built-in SECTION`,
              ),
            ];
      }

      return validateRequiredName({
        name,
        message: t`A name is required for SECTION type`,
        userFriendlyMessage: msg`A name is required for SECTION type`,
      });
    }
    case NavigationMenuItemType.OBJECT: {
      return validateUuidProperty({
        value: targetObjectMetadataUniversalIdentifier,
        message: t`A valid targetObjectMetadataUniversalIdentifier is required for OBJECT type`,
        userFriendlyMessage: msg`A valid targetObjectMetadataUniversalIdentifier is required for OBJECT type`,
      });
    }
    case NavigationMenuItemType.VIEW: {
      return validateUuidProperty({
        value: viewUniversalIdentifier,
        message: t`A valid viewUniversalIdentifier is required for VIEW type`,
        userFriendlyMessage: msg`A valid viewUniversalIdentifier is required for VIEW type`,
      });
    }
    case NavigationMenuItemType.RECORD: {
      return [
        ...validateUuidProperty({
          value: targetRecordId,
          message: t`A valid targetRecordId is required for RECORD type`,
          userFriendlyMessage: msg`A valid targetRecordId is required for RECORD type`,
        }),
        ...validateUuidProperty({
          value: targetObjectMetadataUniversalIdentifier,
          message: t`A valid targetObjectMetadataUniversalIdentifier is required for RECORD type`,
          userFriendlyMessage: msg`A valid targetObjectMetadataUniversalIdentifier is required for RECORD type`,
        }),
      ];
    }
    case NavigationMenuItemType.LINK: {
      return isDefined(link) && (isValidUrl(link) || isSafeInternalPath(link))
        ? []
        : [
            buildInvalidInputError(
              t`A valid link is required for LINK type`,
              msg`A valid link is required for LINK type`,
            ),
          ];
    }
    case NavigationMenuItemType.PAGE_LAYOUT: {
      return validateUuidProperty({
        value: pageLayoutUniversalIdentifier,
        message: t`A valid pageLayoutUniversalIdentifier is required for PAGE_LAYOUT type`,
        userFriendlyMessage: msg`A valid pageLayoutUniversalIdentifier is required for PAGE_LAYOUT type`,
      });
    }
    case NavigationMenuItemType.AGENT_CHAT_CHANNEL: {
      return validateUuidProperty({
        value: agentChatChannelUniversalIdentifier,
        message: t`A valid inbox channel is required for a channel navigation item`,
        userFriendlyMessage: msg`A valid inbox channel is required for a channel navigation item`,
      });
    }
    case NavigationMenuItemType.NATIVE_PAGE: {
      return isNativePageKey(nativePageKey)
        ? []
        : [
            buildInvalidInputError(
              t`A valid nativePageKey is required for NATIVE_PAGE type`,
              msg`A valid nativePageKey is required for NATIVE_PAGE type`,
            ),
          ];
    }
    case NavigationMenuItemType.WORKFLOW: {
      return validateUuidProperty({
        value: workflowUniversalIdentifier,
        message: t`A valid workflowUniversalIdentifier is required for WORKFLOW type`,
        userFriendlyMessage: msg`A valid workflowUniversalIdentifier is required for WORKFLOW type`,
      });
    }
    case NavigationMenuItemType.AGENT: {
      return validateUuidProperty({
        value: agentUniversalIdentifier,
        message: t`A valid agentUniversalIdentifier is required for AGENT type`,
        userFriendlyMessage: msg`A valid agentUniversalIdentifier is required for AGENT type`,
      });
    }
    default: {
      // oxlint-disable-next-line unused-imports/no-unused-vars
      type UnhandledNavigationMenuItemType = AssertUnreachable<typeof type>;

      return [
        buildInvalidInputError(
          t`Unknown navigation menu item type ${type}`,
          msg`Unknown navigation menu item type ${type}`,
        ),
      ];
    }
  }
};
