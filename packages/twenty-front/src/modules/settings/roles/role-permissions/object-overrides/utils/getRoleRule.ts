import {
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';

import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const getRoleRule = ({
  role,
  objectUniversalIdentifier,
  ruleUniversalIdentifier,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string;
  ruleUniversalIdentifier: string | null;
}): RowLevelRecordsPermissionsManifest | undefined =>
  getObjectRecordsPermissions({
    role,
    objectUniversalIdentifier,
  })?.rowLevelRecordsPermissions?.find(
    ({ universalIdentifier }) =>
      universalIdentifier === ruleUniversalIdentifier,
  );
