/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { computePrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/compute-principals-records-permissions.util';
import { restrictRecordsPermissionsToRuntimeLimitingRole } from 'src/engine/permissions/internal/role/utils/restrict-records-permissions-to-runtime-limiting-role.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type RecordsPermissionsByPrincipalsKey = Map<string, RoleRecordsPermissions>;

type RecordsPermissionsByFlatFieldMetadataMaps = WeakMap<
  FlatEntityMaps<OrmFlatFieldMetadata>,
  RecordsPermissionsByPrincipalsKey
>;

type RecordsPermissionsByFlatObjectMetadataMaps = WeakMap<
  FlatEntityMaps<FlatObjectMetadata>,
  RecordsPermissionsByFlatFieldMetadataMaps
>;

// The workspace cache replaces these maps on recompute and never mutates them, so their identities version the memo
const recordsPermissionsCache = new WeakMap<
  Record<string, RoleRecordsPermissions>,
  RecordsPermissionsByFlatObjectMetadataMaps
>();

const getOrCreateRecordsPermissionsByPrincipalsKey = ({
  rolesPermissions,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: Pick<
  PermissionsMetadataMaps,
  'rolesPermissions' | 'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
>): RecordsPermissionsByPrincipalsKey => {
  const byFlatObjectMetadataMaps: RecordsPermissionsByFlatObjectMetadataMaps =
    recordsPermissionsCache.get(rolesPermissions) ?? new WeakMap();
  const byFlatFieldMetadataMaps: RecordsPermissionsByFlatFieldMetadataMaps =
    byFlatObjectMetadataMaps.get(flatObjectMetadataMaps) ?? new WeakMap();
  const byPrincipalsKey: RecordsPermissionsByPrincipalsKey =
    byFlatFieldMetadataMaps.get(flatFieldMetadataMaps) ?? new Map();

  recordsPermissionsCache.set(rolesPermissions, byFlatObjectMetadataMaps);
  byFlatObjectMetadataMaps.set(flatObjectMetadataMaps, byFlatFieldMetadataMaps);
  byFlatFieldMetadataMaps.set(flatFieldMetadataMaps, byPrincipalsKey);

  return byPrincipalsKey;
};

export const getPermissionsPrincipalsRecordsPermissions = ({
  principals,
  metadataMaps,
}: {
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: Pick<
    PermissionsMetadataMaps,
    | 'rolesPermissions'
    | 'flatObjectMetadataMaps'
    | 'flatFieldMetadataMaps'
    | 'temporaryChannelWriteAccess'
  >;
}): RoleRecordsPermissions => {
  const {
    mainPrincipal,
    limitingPrincipal,
    applicationPrincipal,
    runtimeLimitingRole,
  } = principals;
  const recordsPermissionsByPrincipalsKey =
    getOrCreateRecordsPermissionsByPrincipalsKey(metadataMaps);
  // Whole principals rather than their role ids, so no input of the computation can be left out of the key
  const principalsKey = JSON.stringify([
    mainPrincipal,
    limitingPrincipal,
    applicationPrincipal,
    // TODO(@charlesBochet): remove after 2026-12-27. Temporary channel write access for admins and API keys, only to unblock customers who reported broken links, merges and deletes
    metadataMaps.temporaryChannelWriteAccess,
  ]);
  const cachedRecordsPermissions =
    recordsPermissionsByPrincipalsKey.get(principalsKey);
  const recordsPermissions =
    cachedRecordsPermissions ??
    computePrincipalsRecordsPermissions({
      principals: { mainPrincipal, limitingPrincipal, applicationPrincipal },
      rolesPermissions: metadataMaps.rolesPermissions,
      flatObjectMetadataMaps: metadataMaps.flatObjectMetadataMaps,
      flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
      temporaryChannelWriteAccess: metadataMaps.temporaryChannelWriteAccess,
    });

  if (!isDefined(cachedRecordsPermissions)) {
    recordsPermissionsByPrincipalsKey.set(principalsKey, recordsPermissions);
  }

  // A runtime limiting role belongs to one agent run, so it narrows the shared result instead of keying it
  return isDefined(runtimeLimitingRole)
    ? restrictRecordsPermissionsToRuntimeLimitingRole({
        recordsPermissions,
        runtimeLimitingRole,
      })
    : recordsPermissions;
};
