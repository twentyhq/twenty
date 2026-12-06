import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';

import { type ObjectPermissionInput } from 'src/engine/metadata-modules/object-permission/dtos/upsert-object-permissions.input';

// upsertObjectPermissions replaces every override of the role, so the existing ones are carried over
export const setObjectRecordsPermissions = async ({
  roleId,
  objectPermission,
  token,
}: {
  roleId: string;
  objectPermission: ObjectPermissionInput;
  token?: string;
}): Promise<void> => {
  const existingObjectPermissions: ObjectPermissionInput[] =
    await globalThis.testDataSource.query(
      `SELECT "objectMetadataId", "canReadObjectRecords", "canUpdateObjectRecords",
        "canSoftDeleteObjectRecords", "canDestroyObjectRecords"
        FROM core."objectPermission" WHERE "roleId" = $1`,
      [roleId],
    );

  await upsertObjectPermissions({
    expectToFail: false,
    token,
    input: {
      roleId,
      objectPermissions: [
        ...existingObjectPermissions.filter(
          (existingObjectPermission) =>
            existingObjectPermission.objectMetadataId !==
            objectPermission.objectMetadataId,
        ),
        objectPermission,
      ],
    },
  });
};
