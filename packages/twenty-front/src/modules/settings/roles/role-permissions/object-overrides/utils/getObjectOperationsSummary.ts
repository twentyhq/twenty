import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getActionsSummary } from '@/settings/roles/role-permissions/utils/getActionsSummary';
import { i18n } from '@lingui/core';
import { IconAdjustments, type IconComponent } from 'twenty-ui/icon';

export const getObjectOperationsSummary = ({
  operations,
  isAdvanced,
}: {
  operations: SettingsRoleObjectPermissionKey[];
  isAdvanced: boolean;
}): { label: string; Icon: IconComponent } => {
  const summary = getActionsSummary(
    SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter((key) =>
      operations.includes(key),
    ).map((key) => {
      const { label, Icon } = SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[key];

      return { label: i18n._(label), Icon };
    }),
  );

  return isAdvanced ? { ...summary, Icon: IconAdjustments } : summary;
};
