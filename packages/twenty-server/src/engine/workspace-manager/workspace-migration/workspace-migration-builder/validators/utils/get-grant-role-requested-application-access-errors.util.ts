import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getRequestedPermissionRemovedError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-requested-permission-removed-error.util';

const APPLICATION_ACCESS_KEYS = [
  'canAccessApplication',
  'canAccessAllPermissionFlags',
] as const;

type RoleApplicationAccess = Pick<
  UniversalFlatRoleApplication,
  (typeof APPLICATION_ACCESS_KEYS)[number]
>;

export const getGrantRoleRequestedApplicationAccessErrors = ({
  requestedFlatRole,
  flatRoleApplicationMaps,
  grantFlatRole,
  authorizedApplicationUniversalIdentifier,
  fromAccess,
  toAccess,
}: {
  requestedFlatRole: UniversalFlatRole | undefined;
  flatRoleApplicationMaps: UniversalFlatEntityMaps<UniversalFlatRoleApplication>;
  grantFlatRole: Pick<UniversalFlatRole, 'canAccessAllApplications'>;
  authorizedApplicationUniversalIdentifier: string;
  fromAccess: RoleApplicationAccess | undefined;
  toAccess: RoleApplicationAccess | undefined;
}): FlatEntityValidationError[] => {
  if (!isDefined(requestedFlatRole)) {
    return [];
  }

  const requestedAccess = requestedFlatRole.roleApplicationUniversalIdentifiers
    .map(
      (universalIdentifier) =>
        flatRoleApplicationMaps.byUniversalIdentifier[universalIdentifier],
    )
    .find(
      (flatRoleApplication) =>
        flatRoleApplication?.authorizedApplicationUniversalIdentifier ===
        authorizedApplicationUniversalIdentifier,
    );

  const removesRequestedAccess = APPLICATION_ACCESS_KEYS.some((key) => {
    const isRequested =
      requestedAccess?.[key] ?? requestedFlatRole.canAccessAllApplications;
    const wasGranted =
      fromAccess?.[key] ?? grantFlatRole.canAccessAllApplications;
    const isGranted = toAccess?.[key] ?? grantFlatRole.canAccessAllApplications;
    // The role-wide switch may cover a deleted entry today and be turned off tomorrow
    const isDeclaredEntryDeleted =
      requestedAccess?.[key] === true &&
      fromAccess?.[key] === true &&
      !isDefined(toAccess);

    return (isRequested && wasGranted && !isGranted) || isDeclaredEntryDeleted;
  });

  return removesRequestedAccess ? [getRequestedPermissionRemovedError()] : [];
};
