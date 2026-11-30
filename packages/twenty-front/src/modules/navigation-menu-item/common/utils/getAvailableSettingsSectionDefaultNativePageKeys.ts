import { type PermissionFlagType } from 'twenty-shared/constants';

import { SETTINGS_SECTION_DEFAULT_NATIVE_PAGE_KEYS } from '@/navigation-menu-item/common/constants/SettingsSectionDefaultNativePageKeys';
import { hasNativePagePermission } from '@/navigation-menu-item/display/native-page/utils/hasNativePagePermission';

export const getAvailableSettingsSectionDefaultNativePageKeys = (
  permissionFlagMap: Partial<Record<PermissionFlagType, boolean>>,
) =>
  SETTINGS_SECTION_DEFAULT_NATIVE_PAGE_KEYS.filter((nativePageKey) =>
    hasNativePagePermission({ item: { nativePageKey }, permissionFlagMap }),
  );
