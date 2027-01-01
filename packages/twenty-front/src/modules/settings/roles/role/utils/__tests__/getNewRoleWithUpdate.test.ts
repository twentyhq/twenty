import {
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';
import { getNewRoleWithUpdate } from '@/settings/roles/role/utils/getNewRoleWithUpdate';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const ATTACHMENT = STANDARD_OBJECTS.attachment.universalIdentifier;

const advancedObjectMetadataItems = [
  getMockObjectMetadataItemOrThrow('attachment'),
  getMockObjectMetadataItemOrThrow('message'),
];

const newRole = getRoleWithDefaultAdvancedObjectPermissions({
  role: {
    universalIdentifier: 'role',
    label: 'Sales',
    recordsPermissions: {
      canReadAllRecords: true,
      canUpdateAllRecords: true,
      canSoftDeleteAllRecords: true,
      canDestroyAllRecords: true,
      objects: [],
    },
  },
  advancedObjectMetadataItems,
  canUseRowLevelPermissions: true,
});

const getAttachmentRules = (role: Pick<RoleManifest, 'recordsPermissions'>) =>
  role.recordsPermissions.objects.find(
    ({ objectUniversalIdentifier }) => objectUniversalIdentifier === ATTACHMENT,
  )?.rowLevelRecordsPermissions;

const removeDelete = (role: RoleManifest) =>
  getNewRoleWithUpdate({
    role,
    update: {
      recordsPermissions: {
        ...role.recordsPermissions,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
      },
    },
    advancedObjectMetadataItems,
    canUseRowLevelPermissions: true,
  });

describe('getNewRoleWithUpdate', () => {
  it('should give the default rules the new record permissions', () => {
    const updatedRole = removeDelete(newRole);

    expect(updatedRole.recordsPermissions).toMatchObject({
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    });
    expect(getAttachmentRules(updatedRole)).toEqual([
      expect.objectContaining({
        canReadRecords: true,
        canUpdateRecords: true,
        canSoftDeleteRecords: false,
        canDestroyRecords: false,
      }),
    ]);
  });

  it('should keep the rules the person changed', () => {
    const removeUpdate = (rule: RowLevelRecordsPermissionsManifest) => ({
      ...rule,
      canUpdateRecords: false,
    });
    const roleWithChangedRule = getRoleWithUpdatedObject({
      role: newRole,
      objectUniversalIdentifier: ATTACHMENT,
      getUpdatedObject: (object) => ({
        ...object,
        rowLevelRecordsPermissions:
          object.rowLevelRecordsPermissions?.map(removeUpdate),
      }),
    });

    expect(getAttachmentRules(removeDelete(roleWithChangedRule))).toEqual(
      getAttachmentRules(newRole)?.map(removeUpdate),
    );
  });
});
