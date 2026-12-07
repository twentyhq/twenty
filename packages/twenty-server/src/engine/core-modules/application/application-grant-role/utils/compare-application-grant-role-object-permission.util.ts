import { type ApprovedRecordsPermissions } from 'twenty-shared/application';

import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { type ApplicationGrantRoleObjectPermissionComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-object-permission-comparison.type';
import { type ApplicationGrantRolePermissionsComparison } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions-comparison.type';
import { type GrantRoleObjectRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';
import { getEffectiveObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-effective-object-permission.util';

type AllRecordsPermissions = Record<RecordsPermission, boolean>;

type RecordsPermissionComparison = {
  isPending: boolean;
  valueWithoutPending: boolean | null;
};

const compareRecordsPermission = ({
  comparison: {
    requestedPermissions,
    grantPermissions,
    ownObjectUniversalIdentifiers,
  },
  pendingAllRecords,
  allRecordsWithoutPending,
  objectUniversalIdentifier,
  recordsPermission,
}: {
  comparison: ApplicationGrantRolePermissionsComparison;
  pendingAllRecords: AllRecordsPermissions;
  allRecordsWithoutPending: AllRecordsPermissions;
  objectUniversalIdentifier: string;
  recordsPermission: RecordsPermission;
}): RecordsPermissionComparison => {
  const lookup = { objectUniversalIdentifier, recordsPermission };

  const requestedValue = getDeclaredObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });
  const requestedEffectiveValue = getEffectiveObjectPermission({
    ...lookup,
    permissions: requestedPermissions,
  });

  const exceedsGrant =
    !ownObjectUniversalIdentifiers.has(objectUniversalIdentifier) &&
    requestedEffectiveValue &&
    !getEffectiveObjectPermission({ ...lookup, permissions: grantPermissions });

  const isCoveredByPendingAllRecords =
    requestedValue === null && pendingAllRecords[recordsPermission];

  const canKeepRequestedValue =
    !exceedsGrant &&
    (requestedValue !== null || !pendingAllRecords[recordsPermission]);

  const effectiveValueWithoutPending = requestedEffectiveValue && !exceedsGrant;

  return {
    isPending: exceedsGrant && !isCoveredByPendingAllRecords,
    valueWithoutPending: canKeepRequestedValue
      ? requestedValue
      : effectiveValueWithoutPending ===
          allRecordsWithoutPending[recordsPermission]
        ? null
        : effectiveValueWithoutPending,
  };
};

export const compareApplicationGrantRoleObjectPermission = ({
  comparison,
  pendingAllRecords,
  allRecordsWithoutPending,
  objectUniversalIdentifier,
}: {
  comparison: ApplicationGrantRolePermissionsComparison;
  pendingAllRecords: AllRecordsPermissions;
  allRecordsWithoutPending: AllRecordsPermissions;
  objectUniversalIdentifier: string;
}): ApplicationGrantRoleObjectPermissionComparison => {
  const comparisons = RECORDS_PERMISSIONS.map(
    (recordsPermission) =>
      [
        recordsPermission,
        compareRecordsPermission({
          comparison,
          pendingAllRecords,
          allRecordsWithoutPending,
          objectUniversalIdentifier,
          recordsPermission,
        }),
      ] as const,
  );

  return {
    pendingRecordsPermissions: Object.fromEntries(
      comparisons.map(([recordsPermission, { isPending }]) => [
        recordsPermission,
        isPending,
      ]),
    ) as ApprovedRecordsPermissions,
    objectRecordsPermissionsWithoutPending: {
      objectUniversalIdentifier,
      ...(Object.fromEntries(
        comparisons.map(([recordsPermission, { valueWithoutPending }]) => [
          recordsPermission,
          valueWithoutPending,
        ]),
      ) as Omit<
        GrantRoleObjectRecordsPermissions,
        'objectUniversalIdentifier'
      >),
    },
  };
};
