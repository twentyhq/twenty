import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { t } from '@lingui/core/macro';
import { type RecordsPermissionAction } from 'twenty-shared/application';

export type WorkflowAiAgentCrudPermission = {
  key: RecordsPermissionAction;
  // the role settings icons are keyed by their own form fields
  iconPermission: SettingsRoleObjectPermissionKey;
  label: (objectLabel: string) => string;
};

export const CRUD_PERMISSIONS: WorkflowAiAgentCrudPermission[] = [
  {
    key: 'canReadAllRecords',
    iconPermission: 'canReadObjectRecords',
    label: (objectLabel: string) => t`See ${objectLabel}`,
  },
  {
    key: 'canUpdateAllRecords',
    iconPermission: 'canUpdateObjectRecords',
    label: (objectLabel: string) => t`Edit ${objectLabel}`,
  },
  {
    key: 'canSoftDeleteAllRecords',
    iconPermission: 'canSoftDeleteObjectRecords',
    label: (objectLabel: string) => t`Delete ${objectLabel}`,
  },
  {
    key: 'canDestroyAllRecords',
    iconPermission: 'canDestroyObjectRecords',
    label: (objectLabel: string) => t`Destroy ${objectLabel}`,
  },
];
