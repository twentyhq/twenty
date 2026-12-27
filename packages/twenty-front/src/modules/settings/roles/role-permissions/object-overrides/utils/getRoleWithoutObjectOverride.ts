import { type RoleManifest } from 'twenty-shared/application';

export const getRoleWithoutObjectOverride = ({
  role,
  objectUniversalIdentifier,
}: {
  role: RoleManifest;
  objectUniversalIdentifier: string;
}): RoleManifest => ({
  ...role,
  recordsPermissions: {
    ...role.recordsPermissions,
    objects: role.recordsPermissions.objects.filter(
      (object) =>
        object.objectUniversalIdentifier !== objectUniversalIdentifier,
    ),
  },
});
