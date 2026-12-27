import { type AiRunScope } from '@/ai/types/AiRunScope';
import { type LegacyAiRunScope } from '@/ai/types/LegacyAiRunScope';
import { type ObjectRecordsPermissionsGrant } from '@/application/rolePermissionGrantsSchema';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isDefined } from '@/utils/validation/isDefined';

// legacy scopes had no create switch, so create is left to follow update
export const fromLegacyAiRunScope = ({
  canReadAllObjectRecords,
  canUpdateAllObjectRecords,
  canSoftDeleteAllObjectRecords,
  canDestroyAllObjectRecords,
  objectPermissions = [],
  fieldPermissions = [],
  ...otherGrants
}: LegacyAiRunScope): AiRunScope => {
  const objectByUniversalIdentifier = new Map<
    string,
    ObjectRecordsPermissionsGrant
  >(
    objectPermissions.map((objectPermission) => [
      objectPermission.objectUniversalIdentifier,
      {
        objectUniversalIdentifier: objectPermission.objectUniversalIdentifier,
        canReadAllRecords: objectPermission.canReadObjectRecords,
        canUpdateAllRecords: objectPermission.canUpdateObjectRecords,
        canSoftDeleteAllRecords: objectPermission.canSoftDeleteObjectRecords,
        canDestroyAllRecords: objectPermission.canDestroyObjectRecords,
      },
    ]),
  );

  for (const {
    objectUniversalIdentifier,
    fieldUniversalIdentifier,
    canReadFieldValue,
    canUpdateFieldValue,
  } of fieldPermissions) {
    const object = objectByUniversalIdentifier.get(
      objectUniversalIdentifier,
    ) ?? { objectUniversalIdentifier };

    objectByUniversalIdentifier.set(objectUniversalIdentifier, {
      ...object,
      ...(canReadFieldValue === false
        ? {
            unreadableFields: [
              ...(object.unreadableFields ?? []),
              fieldUniversalIdentifier,
            ],
          }
        : {}),
      ...(canUpdateFieldValue === false
        ? {
            uneditableFields: [
              ...(object.uneditableFields ?? []),
              fieldUniversalIdentifier,
            ],
          }
        : {}),
    });
  }

  const objects = [...objectByUniversalIdentifier.values()];
  const hasRecordsPermissions =
    isNonEmptyArray(objects) ||
    [
      canReadAllObjectRecords,
      canUpdateAllObjectRecords,
      canSoftDeleteAllObjectRecords,
      canDestroyAllObjectRecords,
    ].some(isDefined);

  return {
    ...otherGrants,
    ...(hasRecordsPermissions
      ? {
          recordsPermissions: {
            canReadAllRecords: canReadAllObjectRecords,
            canUpdateAllRecords: canUpdateAllObjectRecords,
            canSoftDeleteAllRecords: canSoftDeleteAllObjectRecords,
            canDestroyAllRecords: canDestroyAllObjectRecords,
            ...(isNonEmptyArray(objects) ? { objects } : {}),
          },
        }
      : {}),
  };
};
