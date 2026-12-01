import { type PermissionFlagType } from 'twenty-shared/constants';

import { hasNativePagePermission } from '@/navigation-menu-item/display/native-page/utils/hasNativePagePermission';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isNativePageAvailable = ({
  item,
  permissionFlagMap,
  isBillingEnabled,
}: {
  item: Pick<NavigationMenuItem, 'nativePageKey'>;
  permissionFlagMap: Partial<Record<PermissionFlagType, boolean>>;
  isBillingEnabled: boolean;
}): boolean =>
  (item.nativePageKey !== 'settingsBilling' || isBillingEnabled) &&
  hasNativePagePermission({ item, permissionFlagMap });
