import { isDefined } from 'twenty-shared/utils';

import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const buildRoleExplicitObjectGrants = ({
  role,
  flatObjectPermissionMaps,
}: {
  role: Pick<
    FlatRole,
    | 'id'
    | 'canReadAllObjectRecords'
    | 'canCreateAllObjectRecords'
    | 'canUpdateAllObjectRecords'
    | 'canSoftDeleteAllObjectRecords'
    | 'canDestroyAllObjectRecords'
  >;
  flatObjectPermissionMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          FlatObjectPermission,
          | 'roleId'
          | 'objectMetadataUniversalIdentifier'
          | 'canReadObjectRecords'
          | 'canCreateObjectRecords'
          | 'canUpdateObjectRecords'
          | 'canSoftDeleteObjectRecords'
          | 'canDestroyObjectRecords'
        >
      >
    >;
  };
}): ExplicitObjectGrants => ({
  recordsPermissions: {
    // role-wide grants count, as an inline scope's do: the allowlist only picks the tools a run is handed
    canReadAllRecords: role.canReadAllObjectRecords,
    canCreateAllRecords: role.canCreateAllObjectRecords,
    canUpdateAllRecords: role.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords: role.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords: role.canDestroyAllObjectRecords,
    objects: Object.values(flatObjectPermissionMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatObjectPermission) => flatObjectPermission.roleId === role.id)
      .map((flatObjectPermission) => ({
        objectUniversalIdentifier:
          flatObjectPermission.objectMetadataUniversalIdentifier,
        canReadAllRecords:
          flatObjectPermission.canReadObjectRecords ?? undefined,
        canCreateAllRecords:
          flatObjectPermission.canCreateObjectRecords ?? undefined,
        canUpdateAllRecords:
          flatObjectPermission.canUpdateObjectRecords ?? undefined,
        canSoftDeleteAllRecords:
          flatObjectPermission.canSoftDeleteObjectRecords ?? undefined,
        canDestroyAllRecords:
          flatObjectPermission.canDestroyObjectRecords ?? undefined,
      })),
  },
});
