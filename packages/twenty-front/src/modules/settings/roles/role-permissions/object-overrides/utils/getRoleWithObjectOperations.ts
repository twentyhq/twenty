import { type RoleManifest } from 'twenty-shared/application';

import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';

export const getRoleWithObjectOperations = ({
  role,
  objectUniversalIdentifier,
  ...operationsUpdate
}: {
  role: RoleManifest;
  objectUniversalIdentifier: string;
} & Omit<
  Parameters<typeof getRecordsGrantWithOperations>[0],
  'recordsGrant'
>): RoleManifest =>
  getRoleWithUpdatedObject({
    role,
    objectUniversalIdentifier,
    getUpdatedObject: (object) =>
      getRecordsGrantWithOperations({
        recordsGrant: object,
        ...operationsUpdate,
      }),
  });
