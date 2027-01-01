import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { t } from '@lingui/core/macro';

export const getObjectDisabledOperationReason = ({
  operation,
  applicationName,
}: {
  operation: SettingsRoleObjectPermissionKey;
  applicationName: string;
}) => {
  switch (operation) {
    case 'canReadAllRecords':
      return t`Only ${applicationName} can see`;
    case 'canUpdateAllRecords':
      return t`Only ${applicationName} can edit`;
    case 'canSoftDeleteAllRecords':
      return t`Only ${applicationName} can delete`;
    case 'canDestroyAllRecords':
      return t`Only ${applicationName} can destroy`;
  }
};
