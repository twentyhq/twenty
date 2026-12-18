/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { getPermissionsPrincipalsRecordsPermissions } from 'src/engine/permissions/internal/role/utils/get-permissions-principals-records-permissions.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type RolesPermissions = PermissionsMetadataMaps['rolesPermissions'];

const rolesPermissionsByPickedObjectCache = new WeakMap<
  RolesPermissions,
  Map<string, RolesPermissions>
>();

const recordsPermissionsByPrincipalsCache = new WeakMap<
  PermissionsPrincipalsWithRolesContext,
  WeakMap<RolesPermissions, Map<string, RoleRecordsPermissions>>
>();

const pickObjectFromRolesPermissions = ({
  rolesPermissions,
  objectMetadataId,
}: {
  rolesPermissions: RolesPermissions;
  objectMetadataId: string;
}): RolesPermissions => {
  const rolesPermissionsByPickedObject =
    rolesPermissionsByPickedObjectCache.get(rolesPermissions) ??
    new Map<string, RolesPermissions>();
  const cachedRolesPermissions =
    rolesPermissionsByPickedObject.get(objectMetadataId);

  if (isDefined(cachedRolesPermissions)) {
    return cachedRolesPermissions;
  }

  const pickedRolesPermissions: RolesPermissions = {};

  for (const roleId in rolesPermissions) {
    const roleRecordsPermissions = rolesPermissions[roleId];
    const objectRecordsPermissions =
      roleRecordsPermissions.objects[objectMetadataId];

    pickedRolesPermissions[roleId] = {
      ...roleRecordsPermissions,
      objects: isDefined(objectRecordsPermissions)
        ? { [objectMetadataId]: objectRecordsPermissions }
        : {},
    };
  }

  rolesPermissionsByPickedObject.set(objectMetadataId, pickedRolesPermissions);
  rolesPermissionsByPickedObjectCache.set(
    rolesPermissions,
    rolesPermissionsByPickedObject,
  );

  return pickedRolesPermissions;
};

// Roles combine object by object, so narrowing one object only changes that object's
// records permissions: the others are taken from the already computed ones
export const getPrincipalsRecordsPermissionsNarrowedOnObject = ({
  principals,
  computedRecordPermissions,
  narrowedMetadataMaps,
  narrowedObjectMetadataId,
}: {
  principals: PermissionsPrincipalsWithRolesContext;
  computedRecordPermissions: RoleRecordsPermissions;
  narrowedMetadataMaps: PermissionsMetadataMaps;
  narrowedObjectMetadataId: string;
}): RoleRecordsPermissions => {
  const recordsPermissionsByRolesPermissions =
    recordsPermissionsByPrincipalsCache.get(principals) ??
    new WeakMap<RolesPermissions, Map<string, RoleRecordsPermissions>>();
  const recordsPermissionsByObject =
    recordsPermissionsByRolesPermissions.get(
      narrowedMetadataMaps.rolesPermissions,
    ) ?? new Map<string, RoleRecordsPermissions>();
  const cachedRecordsPermissions = recordsPermissionsByObject.get(
    narrowedObjectMetadataId,
  );

  if (isDefined(cachedRecordsPermissions)) {
    return cachedRecordsPermissions;
  }

  const narrowedObjectRecordsPermissions =
    getPermissionsPrincipalsRecordsPermissions({
      principals,
      metadataMaps: {
        ...narrowedMetadataMaps,
        rolesPermissions: pickObjectFromRolesPermissions({
          rolesPermissions: narrowedMetadataMaps.rolesPermissions,
          objectMetadataId: narrowedObjectMetadataId,
        }),
      },
    }).objects[narrowedObjectMetadataId];
  const recordsPermissions = isDefined(narrowedObjectRecordsPermissions)
    ? {
        ...computedRecordPermissions,
        objects: {
          ...computedRecordPermissions.objects,
          [narrowedObjectMetadataId]: narrowedObjectRecordsPermissions,
        },
      }
    : computedRecordPermissions;

  recordsPermissionsByObject.set(narrowedObjectMetadataId, recordsPermissions);
  recordsPermissionsByRolesPermissions.set(
    narrowedMetadataMaps.rolesPermissions,
    recordsPermissionsByObject,
  );
  recordsPermissionsByPrincipalsCache.set(
    principals,
    recordsPermissionsByRolesPermissions,
  );

  return recordsPermissions;
};
