import { type RoleRecordsPermissionsManifest } from 'twenty-shared/application';

import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';

export const getRoleWithObjectOperations = <
  TRole extends { recordsPermissions?: RoleRecordsPermissionsManifest },
>({
  role,
  objectUniversalIdentifier,
  ...operationsUpdate
}: {
  role: TRole;
  objectUniversalIdentifier: string;
} & Omit<
  Parameters<typeof getRecordsGrantWithOperations>[0],
  'recordsGrant'
>): TRole =>
  getRoleWithUpdatedObject({
    role,
    objectUniversalIdentifier,
    getUpdatedObject: (object) =>
      getRecordsGrantWithOperations({
        recordsGrant: object,
        ...operationsUpdate,
      }),
  });
