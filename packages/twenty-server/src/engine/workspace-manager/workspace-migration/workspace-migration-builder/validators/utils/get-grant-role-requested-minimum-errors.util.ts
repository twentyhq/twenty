import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { findEditableGrantRoleApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-grant-role-application.util';

const ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN = {
  canReadObjectRecords: 'canReadAllObjectRecords',
  canCreateObjectRecords: 'canCreateAllObjectRecords',
  canUpdateObjectRecords: 'canUpdateAllObjectRecords',
  canSoftDeleteObjectRecords: 'canSoftDeleteAllObjectRecords',
  canDestroyObjectRecords: 'canDestroyAllObjectRecords',
} as const;

type ObjectPermissionColumn =
  keyof typeof ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN;

const OBJECT_PERMISSION_COLUMNS = Object.keys(
  ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN,
) as ObjectPermissionColumn[];

type RoleRecordsSwitches = Pick<
  UniversalFlatRole,
  (typeof ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN)[ObjectPermissionColumn]
>;

type ObjectRecordsPermissions = Pick<
  UniversalFlatObjectPermission,
  ObjectPermissionColumn
>;

const getRequestedPermissionRemovedError = (): FlatEntityValidationError => ({
  code: PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
  message: t`Cannot remove a permission the application requests`,
  userFriendlyMessage: msg`The app asks for this permission, so it can't be turned off.`,
});

// Universal maps come from the cache, so roles still carry their id
const findRequestedFlatRole = ({
  grantApplication,
  flatRoleMaps,
}: {
  grantApplication: Pick<FlatApplication, 'requestedRoleId'>;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
}): UniversalFlatRole | undefined =>
  Object.values(flatRoleMaps.byUniversalIdentifier).find(
    (flatRole) =>
      isDefined(flatRole) &&
      'id' in flatRole &&
      flatRole.id === grantApplication.requestedRoleId,
  );

export const getGrantRoleRequestedMinimumErrors = ({
  grantApplication,
  flatRoleMaps,
  flatObjectPermissionMaps,
  fromRoleRecordsSwitches,
  toRoleRecordsSwitches,
  objectUniversalIdentifier,
  fromObjectRecordsPermissions,
  toObjectRecordsPermissions,
}: {
  grantApplication: Pick<FlatApplication, 'requestedRoleId'>;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
  flatObjectPermissionMaps?: UniversalFlatEntityMaps<UniversalFlatObjectPermission>;
  fromRoleRecordsSwitches: RoleRecordsSwitches;
  toRoleRecordsSwitches: RoleRecordsSwitches;
  objectUniversalIdentifier?: string;
  fromObjectRecordsPermissions?: ObjectRecordsPermissions;
  toObjectRecordsPermissions?: ObjectRecordsPermissions;
}): FlatEntityValidationError[] => {
  const requestedFlatRole = findRequestedFlatRole({
    grantApplication,
    flatRoleMaps,
  });

  if (!isDefined(requestedFlatRole)) {
    return [];
  }

  const requestedObjectPermission =
    isDefined(objectUniversalIdentifier) && isDefined(flatObjectPermissionMaps)
      ? requestedFlatRole.objectPermissionUniversalIdentifiers
          .map(
            (universalIdentifier) =>
              flatObjectPermissionMaps.byUniversalIdentifier[
                universalIdentifier
              ],
          )
          .find(
            (flatObjectPermission) =>
              flatObjectPermission?.objectMetadataUniversalIdentifier ===
              objectUniversalIdentifier,
          )
      : undefined;

  // A requested permission still pending approval isn't granted yet, so only a removal counts
  const removesRequestedPermission = OBJECT_PERMISSION_COLUMNS.some(
    (objectPermissionColumn) => {
      const roleColumn =
        ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];

      if (!isDefined(objectUniversalIdentifier)) {
        return (
          requestedFlatRole[roleColumn] &&
          fromRoleRecordsSwitches[roleColumn] &&
          !toRoleRecordsSwitches[roleColumn]
        );
      }

      const requestedValue =
        requestedObjectPermission?.[objectPermissionColumn] ??
        requestedFlatRole[roleColumn];
      const fromValue =
        fromObjectRecordsPermissions?.[objectPermissionColumn] ??
        fromRoleRecordsSwitches[roleColumn];
      const toValue =
        toObjectRecordsPermissions?.[objectPermissionColumn] ??
        toRoleRecordsSwitches[roleColumn];

      // A value the request declares on the object stays declared on the grant, so turning
      // the role-wide switch off later can't take it away
      const isDeclaredRowValueCleared =
        requestedObjectPermission?.[objectPermissionColumn] === true &&
        fromObjectRecordsPermissions?.[objectPermissionColumn] === true &&
        !isDefined(toObjectRecordsPermissions?.[objectPermissionColumn]);

      return (
        (requestedValue && fromValue && !toValue) || isDeclaredRowValueCleared
      );
    },
  );

  return removesRequestedPermission
    ? [getRequestedPermissionRemovedError()]
    : [];
};

export const getGrantObjectPermissionRequestedMinimumErrors = ({
  flatRole,
  buildOptions,
  flatRoleMaps,
  flatObjectPermissionMaps,
  objectUniversalIdentifier,
  fromObjectRecordsPermissions,
  toObjectRecordsPermissions,
}: Parameters<typeof findEditableGrantRoleApplication>[0] & {
  flatRole: UniversalFlatRole;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<UniversalFlatObjectPermission>;
  objectUniversalIdentifier: string;
  fromObjectRecordsPermissions: ObjectRecordsPermissions | undefined;
  toObjectRecordsPermissions: ObjectRecordsPermissions | undefined;
}): FlatEntityValidationError[] => {
  const grantApplication = findEditableGrantRoleApplication({
    flatRole,
    buildOptions,
  });

  return isDefined(grantApplication)
    ? getGrantRoleRequestedMinimumErrors({
        grantApplication,
        flatRoleMaps,
        flatObjectPermissionMaps,
        fromRoleRecordsSwitches: flatRole,
        toRoleRecordsSwitches: flatRole,
        objectUniversalIdentifier,
        fromObjectRecordsPermissions,
        toObjectRecordsPermissions,
      })
    : [];
};
