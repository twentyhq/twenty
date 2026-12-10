import { APPLICATION_REQUESTED_RECORDS_PERMISSION_BY_OPERATION } from '@/settings/applications/access/constants/ApplicationRequestedRecordsPermissionByOperation';
import { type ApplicationAccessOperations } from '@/settings/applications/access/types/ApplicationAccessOperations';
import { type ApplicationGrantRole } from '@/settings/applications/access/types/ApplicationGrantRole';
import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { isDefined } from 'twenty-shared/utils';
import { type ApplicationPendingPermissions } from '~/generated-metadata/graphql';

export type ApplicationObjectAccess = ApplicationAccessOperations & {
  objectMetadataId: string;
};

export type ApplicationAccess = {
  allObjects: ApplicationAccessOperations;
  objects: ApplicationObjectAccess[];
};

export const getApplicationAccess = ({
  grantRole,
  requestedPermissions,
}: {
  grantRole: ApplicationGrantRole;
  requestedPermissions: ApplicationPendingPermissions | null | undefined;
}): ApplicationAccess => {
  const isGrantedOnAllObjects = (
    operation: (typeof SETTINGS_ROLE_OBJECT_PERMISSION_KEYS)[number],
  ) =>
    grantRole[
      SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING[
        operation
      ]
    ] ?? false;

  const requiredOnAllObjects = SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) =>
      requestedPermissions?.recordsPermissions[
        APPLICATION_REQUESTED_RECORDS_PERMISSION_BY_OPERATION[operation]
      ] ?? false,
  );

  const objectMetadataIds = [
    ...new Set([
      ...(grantRole.objectPermissions ?? []).map(
        ({ objectMetadataId }) => objectMetadataId,
      ),
      ...(requestedPermissions?.recordsPermissions.objects ?? []).map(
        ({ objectMetadataId }) => objectMetadataId,
      ),
    ]),
  ];

  return {
    allObjects: {
      granted: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
        isGrantedOnAllObjects,
      ),
      required: requiredOnAllObjects,
    },
    objects: objectMetadataIds.map((objectMetadataId) => {
      const objectPermission = grantRole.objectPermissions?.find(
        (grantObjectPermission) =>
          grantObjectPermission.objectMetadataId === objectMetadataId,
      );
      const requestedObject =
        requestedPermissions?.recordsPermissions.objects.find(
          (requestedObjectPermissions) =>
            requestedObjectPermissions.objectMetadataId === objectMetadataId,
        );

      return {
        objectMetadataId,
        granted: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
          (operation) =>
            objectPermission?.[operation] ?? isGrantedOnAllObjects(operation),
        ),
        required: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter((operation) =>
          isDefined(requestedObject)
            ? requestedObject[
                APPLICATION_REQUESTED_RECORDS_PERMISSION_BY_OPERATION[operation]
              ]
            : requiredOnAllObjects.includes(operation),
        ),
      };
    }),
  };
};
