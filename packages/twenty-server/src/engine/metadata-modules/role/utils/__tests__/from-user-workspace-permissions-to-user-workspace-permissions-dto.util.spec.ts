import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAGS } from 'twenty-shared/constants';
import { type ObjectRecordsPermissions } from 'twenty-shared/types';

import { NO_ROLE_RECORDS_PERMISSIONS } from 'src/engine/permissions/internal/constants/no-role-records-permissions.constant';
import { fromUserWorkspacePermissionsToUserWorkspacePermissionsDto } from 'src/engine/metadata-modules/role/utils/fromUserWorkspacePermissionsToUserWorkspacePermissionsDto';

const OBJECT_METADATA_ID = 'object-metadata-id';

const ALL_RECORDS = {
  canCreateAllRecords: true,
  canReadAllRecords: true,
  canUpdateAllRecords: true,
  canSoftDeleteAllRecords: true,
  canDestroyAllRecords: true,
};

const NO_PERMISSION_FLAGS = Object.fromEntries(
  Object.values(TWENTY_PERMISSION_FLAGS).map((permissionFlag) => [
    permissionFlag,
    false,
  ]),
) as Record<TwentyPermissionFlag, boolean>;

const toDto = (objectRecordsPermissions: ObjectRecordsPermissions) =>
  fromUserWorkspacePermissionsToUserWorkspacePermissionsDto({
    recordsPermissions: {
      ...NO_ROLE_RECORDS_PERMISSIONS,
      objects: { [OBJECT_METADATA_ID]: objectRecordsPermissions },
    },
    permissionFlags: NO_PERMISSION_FLAGS,
    objectMetadataIdsWithReadableRecords: new Set(),
  }).objectRecordsPermissions?.[0];

describe('fromUserWorkspacePermissionsToUserWorkspacePermissionsDto', () => {
  it('should return empty lists for a cache entry written before the upgrade', () => {
    const cachedEntry: ObjectRecordsPermissions = JSON.parse(
      JSON.stringify({ ...ALL_RECORDS, restrictedFields: {} }),
    );

    expect(toDto(cachedEntry)).toMatchObject({
      unreadableFields: [],
      uneditableFields: [],
      restrictedFields: {},
    });
  });

  it('should keep restrictedFields for fronts cached before the deploy', () => {
    expect(
      toDto({
        ...ALL_RECORDS,
        unreadableFields: ['hidden-field-id'],
        uneditableFields: ['hidden-field-id', 'locked-field-id'],
      }),
    ).toMatchObject({
      unreadableFields: ['hidden-field-id'],
      uneditableFields: ['hidden-field-id', 'locked-field-id'],
      restrictedFields: {
        'hidden-field-id': { canRead: false, canUpdate: false },
        'locked-field-id': { canRead: null, canUpdate: false },
      },
    });
  });
});
