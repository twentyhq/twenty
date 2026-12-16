import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type FieldPermission } from '~/generated-metadata/graphql';

// Removing read also removes edit; null means "no restriction" for the server
export const getFieldPermissionWithAllowedChange = ({
  fieldPermission,
  mode,
  isAllowed,
}: {
  fieldPermission: FieldPermission;
  mode: SettingsRoleFieldsSelectMode;
  isAllowed: boolean;
}): FieldPermission => {
  if (mode === 'read') {
    return {
      ...fieldPermission,
      canReadFieldValue: isAllowed ? null : false,
      canUpdateFieldValue: isAllowed
        ? fieldPermission.canUpdateFieldValue
        : false,
    };
  }

  return {
    ...fieldPermission,
    canUpdateFieldValue: isAllowed ? null : false,
  };
};
