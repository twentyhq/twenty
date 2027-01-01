import {
  type LegacyFieldPermissionManifest,
  type LegacyObjectPermissionManifest,
  type LegacyRoleRecordsPermissionsManifest,
  type RoleManifest,
  type RowLevelPermissionRuleManifest,
} from '@/application/roleManifestType';

export const getRecordsPermissionsFromRoleManifest = ({
  role,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
}): Required<
  Pick<
    LegacyRoleRecordsPermissionsManifest,
    | 'canReadAllObjectRecords'
    | 'canUpdateAllObjectRecords'
    | 'canSoftDeleteAllObjectRecords'
    | 'canDestroyAllObjectRecords'
  >
> & {
  objectPermissions: LegacyObjectPermissionManifest[];
  fieldPermissions: LegacyFieldPermissionManifest[];
  rowLevelPermissionRules: RowLevelPermissionRuleManifest[];
} => {
  const { objects, ...allRecordsPermissions } = role.recordsPermissions;

  return {
    canReadAllObjectRecords: allRecordsPermissions.canReadAllRecords ?? false,
    canUpdateAllObjectRecords:
      allRecordsPermissions.canUpdateAllRecords ?? false,
    canSoftDeleteAllObjectRecords:
      allRecordsPermissions.canSoftDeleteAllRecords ?? false,
    canDestroyAllObjectRecords:
      allRecordsPermissions.canDestroyAllRecords ?? false,
    objectPermissions: objects.map((objectRecordsPermissions) => ({
      universalIdentifier: objectRecordsPermissions.universalIdentifier,
      objectUniversalIdentifier:
        objectRecordsPermissions.objectUniversalIdentifier,
      canReadObjectRecords: objectRecordsPermissions.canReadAllRecords,
      canUpdateObjectRecords: objectRecordsPermissions.canUpdateAllRecords,
      canSoftDeleteObjectRecords:
        objectRecordsPermissions.canSoftDeleteAllRecords,
      canDestroyObjectRecords: objectRecordsPermissions.canDestroyAllRecords,
    })),
    fieldPermissions: objects.flatMap(
      ({
        objectUniversalIdentifier,
        unreadableFields = [],
        uneditableFields = [],
        fieldPermissionIdentifiers = [],
      }) =>
        [...new Set([...unreadableFields, ...uneditableFields])].map(
          (fieldUniversalIdentifier) => ({
            universalIdentifier: fieldPermissionIdentifiers.find(
              (fieldPermissionIdentifier) =>
                fieldPermissionIdentifier.fieldUniversalIdentifier ===
                fieldUniversalIdentifier,
            )?.universalIdentifier,
            objectUniversalIdentifier,
            fieldUniversalIdentifier,
            ...(unreadableFields.includes(fieldUniversalIdentifier)
              ? { canReadFieldValue: false }
              : {}),
            ...(uneditableFields.includes(fieldUniversalIdentifier)
              ? { canUpdateFieldValue: false }
              : {}),
          }),
        ),
    ),
    rowLevelPermissionRules: objects.flatMap(
      ({ objectUniversalIdentifier, rowLevelRecordsPermissions = [] }) =>
        rowLevelRecordsPermissions.map((rowLevelRecordsPermissions) => ({
          ...rowLevelRecordsPermissions,
          objectUniversalIdentifier,
        })),
    ),
  };
};
