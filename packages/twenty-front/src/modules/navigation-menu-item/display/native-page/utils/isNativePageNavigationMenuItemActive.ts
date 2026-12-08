import { isNativePageKey } from 'twenty-shared/utils';

import { getNativePageKeyFromPathname } from '@/navigation-menu-item/display/native-page/utils/getNativePageKeyFromPathname';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isNativePageNavigationMenuItemActive = ({
  item,
  pathname,
}: {
  item: Pick<NavigationMenuItem, 'nativePageKey'>;
  pathname: string;
}): boolean =>
  isNativePageKey(item.nativePageKey) &&
  getNativePageKeyFromPathname(pathname) === item.nativePageKey;
