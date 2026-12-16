import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const isFieldAllowedByFieldPermission = ({
  fieldPermission,
  mode,
}: {
  fieldPermission:
    | Pick<FieldPermission, 'canReadFieldValue' | 'canUpdateFieldValue'>
    | undefined;
  mode: SettingsRoleFieldsSelectMode;
}) => {
  if (fieldPermission?.canReadFieldValue === false) {
    return false;
  }

  return mode === 'read' || fieldPermission?.canUpdateFieldValue !== false;
};
