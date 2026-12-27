import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export const CORE_AGENT_RECORD_ACCESS_LEVELS = [
  {
    level: 'see',
    objectKey: 'canReadObjectRecords',
    label: msg`See`,
    allRecordsLabel: msg`See all records`,
  },
  {
    level: 'edit',
    objectKey: 'canUpdateObjectRecords',
    label: msg`Edit`,
    allRecordsLabel: msg`Edit all records`,
  },
  {
    level: 'delete',
    objectKey: 'canSoftDeleteObjectRecords',
    label: msg`Delete`,
    allRecordsLabel: msg`Delete all records`,
  },
  {
    level: 'destroy',
    objectKey: 'canDestroyObjectRecords',
    label: msg`Destroy`,
    allRecordsLabel: msg`Destroy all records`,
  },
] as const satisfies readonly {
  level: string;
  objectKey: SettingsRoleObjectPermissionKey;
  label: MessageDescriptor;
  allRecordsLabel: MessageDescriptor;
}[];
