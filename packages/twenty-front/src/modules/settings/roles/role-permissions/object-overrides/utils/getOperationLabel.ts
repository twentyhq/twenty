import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { t } from '@lingui/core/macro';

export const getOperationLabel = ({
  operation,
  objectLabel,
}: {
  operation: SettingsRoleObjectPermissionKey;
  objectLabel: string;
}) => {
  switch (operation) {
    case 'canReadAllRecords':
      return t`See ${objectLabel}`;
    case 'canUpdateAllRecords':
      return t`Edit ${objectLabel}`;
    case 'canSoftDeleteAllRecords':
      return t`Delete ${objectLabel}`;
    case 'canDestroyAllRecords':
      return t`Destroy ${objectLabel}`;
  }
};
