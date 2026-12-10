import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { OBJECT_PERMISSION_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-columns.constant';
import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { findEditableGrantRoleApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/find-editable-grant-role-application.util';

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
  toRoleRecordsSwitches,
  objectUniversalIdentifier,
  toObjectRecordsPermissions,
}: {
  grantApplication: Pick<FlatApplication, 'requestedRoleId'>;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
  flatObjectPermissionMaps?: UniversalFlatEntityMaps<UniversalFlatObjectPermission>;
  toRoleRecordsSwitches: RoleRecordsSwitches;
  objectUniversalIdentifier?: string;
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

  const removesRequestedPermission = OBJECT_PERMISSION_COLUMNS.some(
    (objectPermissionColumn) => {
      const roleColumn =
        ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn];

      if (
        !isDefined(objectUniversalIdentifier) &&
        requestedFlatRole[roleColumn] &&
        !toRoleRecordsSwitches[roleColumn]
      ) {
        return true;
      }

      if (!isDefined(objectUniversalIdentifier)) {
        return false;
      }

      const requestedValue =
        requestedObjectPermission?.[objectPermissionColumn] ??
        requestedFlatRole[roleColumn];
      const grantValue =
        toObjectRecordsPermissions?.[objectPermissionColumn] ??
        toRoleRecordsSwitches[roleColumn];

      return requestedValue && !grantValue;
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
  toObjectRecordsPermissions,
}: Parameters<typeof findEditableGrantRoleApplication>[0] & {
  flatRole: UniversalFlatRole;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
  flatObjectPermissionMaps: UniversalFlatEntityMaps<UniversalFlatObjectPermission>;
  objectUniversalIdentifier: string;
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
        toRoleRecordsSwitches: flatRole,
        objectUniversalIdentifier,
        toObjectRecordsPermissions,
      })
    : [];
};
