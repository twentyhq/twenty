/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type RecordsPermissionsMetadataMaps = Pick<
  PermissionsMetadataMaps,
  | 'rolesPermissions'
  | 'flatObjectMetadataMaps'
  | 'flatFieldMetadataMaps'
  | 'temporaryChannelWriteAccess'
>;

// Each check reads one object's entry but this computes every object's, so it runs
// once per principals and metadata snapshot; both are immutable, so a hit is never stale
const recordsPermissionsByMetadataMapsByPrincipals = new WeakMap<
  PermissionsPrincipalsWithRolesContext,
  WeakMap<RecordsPermissionsMetadataMaps, RoleRecordsPermissions>
>();

export const getPermissionsPrincipalsRecordsPermissions = ({
  principals,
  metadataMaps,
}: {
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: RecordsPermissionsMetadataMaps;
}): RoleRecordsPermissions => {
  const recordsPermissionsByMetadataMaps =
    recordsPermissionsByMetadataMapsByPrincipals.get(principals) ??
    new WeakMap<RecordsPermissionsMetadataMaps, RoleRecordsPermissions>();
  const cachedRecordsPermissions =
    recordsPermissionsByMetadataMaps.get(metadataMaps);

  if (isDefined(cachedRecordsPermissions)) {
    return cachedRecordsPermissions;
  }

  const recordsPermissions = computePrincipalsRecordsPermissions({
    principals,
    rolesPermissions: metadataMaps.rolesPermissions,
    flatObjectMetadataMaps: metadataMaps.flatObjectMetadataMaps,
    flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
    // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
    temporaryChannelWriteAccess: metadataMaps.temporaryChannelWriteAccess,
  });

  recordsPermissionsByMetadataMaps.set(metadataMaps, recordsPermissions);
  recordsPermissionsByMetadataMapsByPrincipals.set(
    principals,
    recordsPermissionsByMetadataMaps,
  );

  return recordsPermissions;
};
