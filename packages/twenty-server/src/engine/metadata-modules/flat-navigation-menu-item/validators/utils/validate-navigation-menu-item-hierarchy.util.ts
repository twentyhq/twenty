import { msg, t } from '@lingui/core/macro';
import {
  NavigationMenuItemType,
  SETTINGS_NATIVE_PAGE_KEYS,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NAVIGATION_MENU_ITEM_CONTAINER_TYPES } from 'src/engine/metadata-modules/flat-navigation-menu-item/constants/navigation-menu-item-container-types.constant';
import { NavigationMenuItemExceptionCode } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const ALLOWED_PARENT_TYPES_BY_TYPE: Partial<
  Record<NavigationMenuItemType, NavigationMenuItemType[]>
> = {
  [NavigationMenuItemType.TAB]: [],
  [NavigationMenuItemType.SECTION]: [NavigationMenuItemType.TAB],
  [NavigationMenuItemType.FOLDER]: [
    NavigationMenuItemType.TAB,
    NavigationMenuItemType.SECTION,
  ],
};

type NavigationMenuItemHierarchyNode = {
  type: NavigationMenuItemType | undefined;
  nativePageKey?: string | null;
};

const isSettingsNativePage = ({
  type,
  nativePageKey,
}: NavigationMenuItemHierarchyNode) =>
  type === NavigationMenuItemType.NATIVE_PAGE &&
  SETTINGS_NATIVE_PAGE_KEYS.some(
    (settingsNativePageKey) => settingsNativePageKey === nativePageKey,
  );

const getParentTypeErrors = ({
  type,
  nativePageKey,
  parentType,
  parentBuiltInSectionKey,
}: NavigationMenuItemHierarchyNode & {
  parentType: NavigationMenuItemType | undefined;
  parentBuiltInSectionKey?: string | null;
}): FlatEntityValidationError<NavigationMenuItemExceptionCode>[] => {
  if (!isDefined(type) || !isDefined(parentType)) {
    return [];
  }

  if (isDefined(parentBuiltInSectionKey)) {
    if (
      parentBuiltInSectionKey === 'settings' &&
      isSettingsNativePage({ type, nativePageKey })
    ) {
      return [];
    }

    return [
      {
        code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
        message: t`A ${type} navigation menu item cannot be placed inside a built-in section`,
        userFriendlyMessage: msg`A ${type} navigation menu item cannot be placed inside a built-in section`,
      },
    ];
  }

  const allowedParentTypes =
    ALLOWED_PARENT_TYPES_BY_TYPE[type] ?? NAVIGATION_MENU_ITEM_CONTAINER_TYPES;

  if (allowedParentTypes.includes(parentType)) {
    return [];
  }

  return [
    {
      code: NavigationMenuItemExceptionCode.INVALID_NAVIGATION_MENU_ITEM_INPUT,
      message: t`A ${type} navigation menu item cannot be placed inside a ${parentType}`,
      userFriendlyMessage: msg`A ${type} navigation menu item cannot be placed inside a ${parentType}`,
    },
  ];
};

export const validateNavigationMenuItemHierarchy = ({
  type,
  nativePageKey,
  builtInSectionKey,
  parentType,
  parentBuiltInSectionKey,
  children = [],
}: NavigationMenuItemHierarchyNode & {
  builtInSectionKey?: string | null;
  parentType: NavigationMenuItemType | undefined;
  parentBuiltInSectionKey?: string | null;
  children?: NavigationMenuItemHierarchyNode[];
}): FlatEntityValidationError<NavigationMenuItemExceptionCode>[] => [
  ...getParentTypeErrors({
    type,
    nativePageKey,
    parentType,
    parentBuiltInSectionKey,
  }),
  ...children.flatMap((child) =>
    getParentTypeErrors({
      ...child,
      parentType: type,
      parentBuiltInSectionKey: builtInSectionKey,
    }),
  ),
];
