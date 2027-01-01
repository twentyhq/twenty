import {
  type ObjectRecordsPermissionsManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';

export const getObjectRecordsPermissions = ({
  role,
  objectUniversalIdentifier,
}: {
  role: { recordsPermissions?: RoleRecordsPermissionsManifest };
  objectUniversalIdentifier: string | undefined;
}): ObjectRecordsPermissionsManifest | undefined =>
  role.recordsPermissions?.objects?.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  );
