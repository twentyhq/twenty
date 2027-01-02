import {
  SETTINGS_ROLE_ITEM_TYPES,
  type SettingsRoleItemType,
} from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';

export const getRoleItemTypes = ({
  isMetadataSharingEnabled,
}: {
  isMetadataSharingEnabled: boolean;
}): SettingsRoleItemType[] =>
  isMetadataSharingEnabled
    ? SETTINGS_ROLE_ITEM_TYPES
    : SETTINGS_ROLE_ITEM_TYPES.map((itemType) => ({
        ...itemType,
        actions: itemType.actions.filter(
          ({ itemPermissionFlag }) => !itemPermissionFlag.endsWith('.share'),
        ),
      }));
