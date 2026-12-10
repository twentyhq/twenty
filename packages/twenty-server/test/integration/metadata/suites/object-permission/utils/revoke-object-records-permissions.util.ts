import { setObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/set-object-records-permissions.util';

export const revokeObjectRecordsPermissions = async ({
  roleId,
  objectMetadataId,
  token,
}: {
  roleId: string;
  objectMetadataId: string;
  token?: string;
}): Promise<void> =>
  setObjectRecordsPermissions({
    roleId,
    token,
    objectPermission: {
      objectMetadataId,
      canReadObjectRecords: false,
      canUpdateObjectRecords: false,
      canSoftDeleteObjectRecords: false,
      canDestroyObjectRecords: false,
    },
  });
