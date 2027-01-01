import {
  buildRecordsPermissions,
  type RolePermissionGrants,
} from 'twenty-shared/application';

import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';

export const addOwnGrantsToGrantRolePermissions = ({
  grantPermissions,
  ownObjectUniversalIdentifiers,
  ownApplicationUniversalIdentifier,
}: Pick<
  ApplicationGrantRolePermissionsComparison,
  | 'grantPermissions'
  | 'ownObjectUniversalIdentifiers'
  | 'ownApplicationUniversalIdentifier'
>): RolePermissionGrants => ({
  ...grantPermissions,
  recordsPermissions: {
    ...grantPermissions.recordsPermissions,
    objects: [
      ...(grantPermissions.recordsPermissions?.objects ?? []).filter(
        ({ objectUniversalIdentifier }) =>
          !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier),
      ),
      ...[...ownObjectUniversalIdentifiers].map(
        (objectUniversalIdentifier) => ({
          objectUniversalIdentifier,
          ...buildRecordsPermissions(() => true),
        }),
      ),
    ],
  },
  applicationPermissions: [
    ...(grantPermissions.applicationPermissions ?? []).filter(
      ({ applicationUniversalIdentifier }) =>
        applicationUniversalIdentifier !== ownApplicationUniversalIdentifier,
    ),
    {
      applicationUniversalIdentifier: ownApplicationUniversalIdentifier,
      canAccessApplication: true,
      canAccessAllPermissionFlags: true,
    },
  ],
});
