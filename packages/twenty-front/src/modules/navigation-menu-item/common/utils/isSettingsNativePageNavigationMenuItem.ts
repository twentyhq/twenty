import {
  type NativePageKey,
  NavigationMenuItemType,
  SETTINGS_NATIVE_PAGE_KEYS,
} from 'twenty-shared/types';
import { isNativePageKey } from 'twenty-shared/utils';

import { type NavigationMenuItem } from '~/generated-metadata/graphql';

const SETTINGS_NATIVE_PAGE_KEY_LIST: readonly NativePageKey[] =
  SETTINGS_NATIVE_PAGE_KEYS;

export const isSettingsNativePageNavigationMenuItem = (
  item: Pick<NavigationMenuItem, 'type' | 'nativePageKey'>,
) =>
  item.type === NavigationMenuItemType.NATIVE_PAGE &&
  isNativePageKey(item.nativePageKey) &&
  SETTINGS_NATIVE_PAGE_KEY_LIST.includes(item.nativePageKey);
