import { type FieldPermissionAction } from 'twenty-shared/application';
import {
  type ObjectRecordsOperationType,
  type ObjectRecordsPermissions,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsPermission,
  canRlsRuleAccessOperation,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildAllRecordsOperations } from 'src/engine/permissions/internal/role/utils/build-all-records-operations.util';
import { buildRowLevelRuleOperations } from 'src/engine/permissions/internal/role/utils/build-row-level-rule-operations.util';
import { getFlatFieldMetadatasWithDisabledActionsByObjectId } from 'src/engine/permissions/internal/role/utils/get-flat-field-metadatas-with-disabled-actions-by-object-id.util';
import { isObjectOperationDisabled } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const restrictObjectRecordsPermissionsToDisabledActions = ({
  objectRecordsPermissions,
  flatObjectMetadata,
}: {
  objectRecordsPermissions: ObjectRecordsPermissions;
  flatObjectMetadata: FlatObjectMetadata;
}): ObjectRecordsPermissions => {
  const isEnabled = (operationType: ObjectRecordsOperationType) =>
    !isObjectOperationDisabled({
      objectMetadata: flatObjectMetadata,
      operationType,
    });
  const { rowLevelRecordsPermissions } = objectRecordsPermissions;

  return {
    ...objectRecordsPermissions,
    ...buildAllRecordsOperations(
      (operationType) =>
        canAccessThroughAllRecordsPermission({
          objectRecordsPermissions,
          operationType,
        }) && isEnabled(operationType),
    ),
    ...(isDefined(rowLevelRecordsPermissions) && {
      rowLevelRecordsPermissions: rowLevelRecordsPermissions.map((rule) => ({
        ...rule,
        ...buildRowLevelRuleOperations(
          (operationType) =>
            canRlsRuleAccessOperation({ rule, operationType }) &&
            isEnabled(operationType),
        ),
      })),
    }),
  };
};

// Like saved field permissions, the label identifier always stays readable
const getEnforcedFieldPermissionActions = ({
  flatFieldMetadata,
  labelIdentifierFieldMetadataId,
}: {
  flatFieldMetadata: Pick<
    OrmFlatFieldMetadata,
    'id' | 'disabledFieldPermissionActions'
  >;
  labelIdentifierFieldMetadataId: string | null;
}): FieldPermissionAction[] =>
  (flatFieldMetadata.disabledFieldPermissionActions ?? []).filter(
    (action) =>
      action !== 'canReadFieldValue' ||
      flatFieldMetadata.id !== labelIdentifierFieldMetadataId,
  );

const restrictFieldsToDisabledActions = ({
  objectRecordsPermissions: { unreadableFields, uneditableFields },
  fieldsWithDisabledActions,
  labelIdentifierFieldMetadataId,
}: {
  objectRecordsPermissions: Pick<
    ObjectRecordsPermissions,
    'unreadableFields' | 'uneditableFields'
  >;
  fieldsWithDisabledActions: OrmFlatFieldMetadata[];
  labelIdentifierFieldMetadataId: string | null;
}): Pick<ObjectRecordsPermissions, 'unreadableFields' | 'uneditableFields'> => {
  const restrictedUnreadableFields = new Set(unreadableFields);
  const restrictedUneditableFields = new Set(uneditableFields);

  for (const flatFieldMetadata of fieldsWithDisabledActions) {
    const enforcedActions = getEnforcedFieldPermissionActions({
      flatFieldMetadata,
      labelIdentifierFieldMetadataId,
    });

    if (enforcedActions.includes('canReadFieldValue')) {
      restrictedUnreadableFields.add(flatFieldMetadata.id);
      restrictedUneditableFields.add(flatFieldMetadata.id);
    }

    if (enforcedActions.includes('canUpdateFieldValue')) {
      restrictedUneditableFields.add(flatFieldMetadata.id);
    }
  }

  return {
    unreadableFields: [...restrictedUnreadableFields],
    uneditableFields: [...restrictedUneditableFields],
  };
};

export const restrictRecordsPermissionsToDisabledActions = ({
  recordsPermissions,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  actingApplicationId,
}: {
  recordsPermissions: RoleRecordsPermissions;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  actingApplicationId: string | undefined;
}): RoleRecordsPermissions => {
  const fieldsWithDisabledActionsByObjectId =
    getFlatFieldMetadatasWithDisabledActionsByObjectId(flatFieldMetadataMaps);
  let restrictedObjects: RoleRecordsPermissions['objects'] | undefined;

  for (const [objectMetadataId, objectRecordsPermissions] of Object.entries(
    recordsPermissions.objects,
  )) {
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (
      !isDefined(flatObjectMetadata) ||
      !isDefined(objectRecordsPermissions)
    ) {
      continue;
    }

    const isOwnedByActingApplication =
      flatObjectMetadata.applicationId === actingApplicationId;
    const fieldsWithDisabledActions = (
      fieldsWithDisabledActionsByObjectId.get(objectMetadataId) ?? []
    ).filter(
      (flatFieldMetadata) =>
        flatFieldMetadata.applicationId !== actingApplicationId,
    );

    if (
      (isOwnedByActingApplication ||
        !isNonEmptyArray(flatObjectMetadata.disabledObjectPermissionActions)) &&
      !isNonEmptyArray(fieldsWithDisabledActions)
    ) {
      continue;
    }

    restrictedObjects ??= { ...recordsPermissions.objects };
    restrictedObjects[objectMetadataId] = {
      ...(isOwnedByActingApplication
        ? objectRecordsPermissions
        : restrictObjectRecordsPermissionsToDisabledActions({
            objectRecordsPermissions,
            flatObjectMetadata,
          })),
      ...restrictFieldsToDisabledActions({
        objectRecordsPermissions,
        fieldsWithDisabledActions,
        labelIdentifierFieldMetadataId:
          flatObjectMetadata.labelIdentifierFieldMetadataId,
      }),
    };
  }

  return isDefined(restrictedObjects)
    ? { ...recordsPermissions, objects: restrictedObjects }
    : recordsPermissions;
};
