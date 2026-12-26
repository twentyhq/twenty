import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';

export const getObjectRecordsPermissions = ({
  role,
  objectUniversalIdentifier,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string | undefined;
}): ObjectRecordsPermissionsManifest | undefined =>
  role.recordsPermissions.objects.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  );
