import { matchPath } from 'react-router-dom';
import { NATIVE_PAGE_KEYS, type NativePageKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { NATIVE_PAGE_NAVIGATION_MENU_ITEM_CONFIGS } from '@/navigation-menu-item/display/native-page/constants/NativePageNavigationMenuItemConfigs';

export const getNativePageKeyFromPathname = (
  pathname: string,
): NativePageKey | null =>
  NATIVE_PAGE_KEYS.find((nativePageKey) =>
    NATIVE_PAGE_NAVIGATION_MENU_ITEM_CONFIGS[
      nativePageKey
    ].activePathPatterns.some((pattern) =>
      isDefined(matchPath(pattern, pathname)),
    ),
  ) ?? null;
