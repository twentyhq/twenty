import { PermissionFlagType } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type ObjectRecordsPermissions,
  type RowLevelPermissionPredicate,
  type RowLevelPermissionPredicateGroup,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FieldPermissionEntity } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.entity';
import { type ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { type ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const WORKFLOW_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS: string[] = [
  STANDARD_OBJECTS.workflowRun.universalIdentifier,
];

type RoleDefinitionForRecordsPermissions = Pick<
  FlatRole,
  | 'canReadAllObjectRecords'
  | 'canUpdateAllObjectRecords'
  | 'canSoftDeleteAllObjectRecords'
  | 'canDestroyAllObjectRecords'
  | 'canCreateAllObjectRecords'
> & {
  isPermissionFlagGranted: (permissionFlag: PermissionFlagType) => boolean;
  // an AI run scope leaves system objects readable unless it says otherwise
  areSystemObjectsReadableByDefault?: boolean;
  isPrincipalBaseAccessRole: boolean;
  objectPermissions: Pick<
    ObjectPermissionEntity,
    | 'objectMetadataId'
    | 'canCreateObjectRecords'
    | 'canReadObjectRecords'
    | 'canUpdateObjectRecords'
    | 'canSoftDeleteObjectRecords'
    | 'canDestroyObjectRecords'
  >[];
  fieldPermissions: Pick<
    FieldPermissionEntity,
    | 'objectMetadataId'
    | 'fieldMetadataId'
    | 'rowLevelPermissionRuleId'
    | 'sourceFieldMetadataId'
    | 'canReadFieldValue'
    | 'canUpdateFieldValue'
  >[];
  rowLevelPermissionRules: Pick<
    RowLevelPermissionRuleEntity,
    | 'id'
    | 'objectMetadataId'
    | 'canCreateRecords'
    | 'canReadRecords'
    | 'canUpdateRecords'
    | 'canSoftDeleteRecords'
    | 'canDestroyRecords'
  >[];
  rowLevelPermissionPredicates: (RowLevelPermissionPredicate & {
    rowLevelPermissionRuleId: string | null;
  })[];
  rowLevelPermissionPredicateGroups: (RowLevelPermissionPredicateGroup & {
    rowLevelPermissionRuleId: string | null;
  })[];
};

type ObjectRecordsAccess = {
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canSoftDelete: boolean;
  canDestroy: boolean;
};

const grantAllObjectRecordsAccess = (
  isGranted: boolean,
): ObjectRecordsAccess => ({
  canCreate: isGranted,
  canRead: isGranted,
  canUpdate: isGranted,
  canSoftDelete: isGranted,
  canDestroy: isGranted,
});

const resolveObjectRecordsAccess = ({
  objectMetadata: { id: objectMetadataId, isSystem, universalIdentifier },
  roleDefinition,
}: {
  objectMetadata: Pick<
    ObjectMetadataEntity,
    'id' | 'isSystem' | 'universalIdentifier'
  >;
  roleDefinition: RoleDefinitionForRecordsPermissions;
}): ObjectRecordsAccess => {
  const {
    isPermissionFlagGranted,
    objectPermissions,
    areSystemObjectsReadableByDefault = false,
  } = roleDefinition;

  if (
    WORKFLOW_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.includes(universalIdentifier)
  ) {
    return grantAllObjectRecordsAccess(
      isPermissionFlagGranted(PermissionFlagType.WORKFLOWS),
    );
  }

  if (
    universalIdentifier === STANDARD_OBJECTS.workspaceMember.universalIdentifier
  ) {
    return {
      ...grantAllObjectRecordsAccess(
        isPermissionFlagGranted(PermissionFlagType.WORKSPACE_MEMBERS),
      ),
      canRead: true,
    };
  }

  const objectPermissionOverride = objectPermissions.find(
    (objectPermission) =>
      objectPermission.objectMetadataId === objectMetadataId,
  );

  return {
    canCreate:
      objectPermissionOverride?.canCreateObjectRecords ??
      roleDefinition.canCreateAllObjectRecords,
    canRead:
      objectPermissionOverride?.canReadObjectRecords ??
      (roleDefinition.canReadAllObjectRecords ||
        (isSystem && areSystemObjectsReadableByDefault)),
    canUpdate:
      objectPermissionOverride?.canUpdateObjectRecords ??
      roleDefinition.canUpdateAllObjectRecords,
    canSoftDelete:
      objectPermissionOverride?.canSoftDeleteObjectRecords ??
      roleDefinition.canSoftDeleteAllObjectRecords,
    canDestroy:
      objectPermissionOverride?.canDestroyObjectRecords ??
      roleDefinition.canDestroyAllObjectRecords,
  };
};

const buildUnreadableAndUneditableFields = ({
  objectMetadata,
  fieldPermissions,
  resolveMorphRelationPermissionFieldIds,
  resolveSearchVectorPermissionFieldIds,
  isLabelIdentifierAlwaysReadable,
}: {
  objectMetadata: Pick<ObjectMetadataEntity, 'labelIdentifierFieldMetadataId'>;
  fieldPermissions: RoleDefinitionForRecordsPermissions['fieldPermissions'];
  resolveMorphRelationPermissionFieldIds: (fieldMetadataId: string) => string[];
  resolveSearchVectorPermissionFieldIds: (fieldMetadataId: string) => string[];
  isLabelIdentifierAlwaysReadable: boolean;
}): { unreadableFields: string[]; uneditableFields: string[] } => {
  const unreadableFields = new Set<string>();
  const uneditableFields = new Set<string>();

  for (const fieldPermission of fieldPermissions) {
    const isUnreadable =
      fieldPermission.canReadFieldValue === false &&
      !(
        isLabelIdentifierAlwaysReadable &&
        fieldPermission.fieldMetadataId ===
          objectMetadata.labelIdentifierFieldMetadataId
      );

    for (const restrictedFieldId of resolveMorphRelationPermissionFieldIds(
      fieldPermission.fieldMetadataId,
    )) {
      if (isUnreadable) {
        unreadableFields.add(restrictedFieldId);
      }

      if (isUnreadable || fieldPermission.canUpdateFieldValue === false) {
        uneditableFields.add(restrictedFieldId);
      }
    }

    if (isUnreadable) {
      for (const searchVectorFieldId of resolveSearchVectorPermissionFieldIds(
        fieldPermission.fieldMetadataId,
      )) {
        unreadableFields.add(searchVectorFieldId);
      }
    }
  }

  return {
    unreadableFields: [...unreadableFields],
    uneditableFields: [...uneditableFields],
  };
};

const NO_FIELDS = {
  unreadableFields: [],
  uneditableFields: [],
  unreadableNestedFields: [],
};

const buildUnreadableNestedFields = ({
  fieldPermissions,
  resolveSearchVectorPermissionFieldIds,
}: {
  fieldPermissions: RoleDefinitionForRecordsPermissions['fieldPermissions'];
  resolveSearchVectorPermissionFieldIds: (fieldMetadataId: string) => string[];
}): Pick<ObjectRecordsPermissions, 'unreadableNestedFields'> => {
  const unreadableNestedFields = fieldPermissions.flatMap(
    ({ fieldMetadataId, sourceFieldMetadataId }) =>
      isDefined(sourceFieldMetadataId)
        ? [
            fieldMetadataId,
            ...resolveSearchVectorPermissionFieldIds(fieldMetadataId),
          ].map((restrictedFieldMetadataId) => ({
            fieldMetadataId: restrictedFieldMetadataId,
            sourceFieldMetadataId,
          }))
        : [],
  );

  return { unreadableNestedFields };
};

const buildObjectRecordsPermissions = ({
  objectRecordsAccess,
  objectFields,
  rowLevelRecordsPermissions,
}: {
  objectRecordsAccess: ObjectRecordsAccess;
  objectFields: Pick<
    ObjectRecordsPermissions,
    'unreadableFields' | 'uneditableFields' | 'unreadableNestedFields'
  >;
  rowLevelRecordsPermissions: RowLevelRecordsPermissions[];
}): ObjectRecordsPermissions => ({
  canCreateAllRecords: objectRecordsAccess.canCreate,
  canReadAllRecords: objectRecordsAccess.canRead,
  canUpdateAllRecords: objectRecordsAccess.canUpdate,
  canSoftDeleteAllRecords: objectRecordsAccess.canSoftDelete,
  canDestroyAllRecords: objectRecordsAccess.canDestroy,
  ...objectFields,
  ...(rowLevelRecordsPermissions.length > 0 && { rowLevelRecordsPermissions }),
});

export const computeRoleRecordsPermissions = ({
  roleDefinition,
  objectMetadataCollection,
  resolveMorphRelationPermissionFieldIds,
  resolveSearchVectorPermissionFieldIds,
}: {
  roleDefinition: RoleDefinitionForRecordsPermissions;
  objectMetadataCollection: Pick<
    ObjectMetadataEntity,
    'id' | 'isSystem' | 'universalIdentifier' | 'labelIdentifierFieldMetadataId'
  >[];
  resolveMorphRelationPermissionFieldIds: (fieldMetadataId: string) => string[];
  resolveSearchVectorPermissionFieldIds: (fieldMetadataId: string) => string[];
}): RoleRecordsPermissions => {
  const {
    isPermissionFlagGranted,
    fieldPermissions,
    rowLevelPermissionRules,
    rowLevelPermissionPredicates,
    rowLevelPermissionPredicateGroups,
  } = roleDefinition;
  const objects: RoleRecordsPermissions['objects'] = {};

  for (const objectMetadata of objectMetadataCollection) {
    const { id: objectMetadataId, universalIdentifier } = objectMetadata;

    const isWorkflowObject =
      WORKFLOW_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.includes(
        universalIdentifier,
      );
    const objectRecordsAccess = resolveObjectRecordsAccess({
      objectMetadata,
      roleDefinition,
    });
    const hasAiAccess =
      universalIdentifier !==
        STANDARD_OBJECTS.agentChatThread.universalIdentifier ||
      roleDefinition.isPrincipalBaseAccessRole ||
      isPermissionFlagGranted(PermissionFlagType.AI);

    const rowLevelRecordsPermissions = rowLevelPermissionRules
      .filter((rule) => rule.objectMetadataId === objectMetadataId)
      .map((rule) => ({
        rule,
        predicates: rowLevelPermissionPredicates.filter(
          ({ rowLevelPermissionRuleId }) =>
            rowLevelPermissionRuleId === rule.id,
        ),
      }))
      .filter(({ predicates }) => predicates.length > 0)
      .map(({ rule, predicates }): RowLevelRecordsPermissions => ({
        ruleId: rule.id,
        canCreateRecords: rule.canCreateRecords && hasAiAccess,
        canReadRecords: rule.canReadRecords && hasAiAccess,
        canUpdateRecords: rule.canUpdateRecords && hasAiAccess,
        canSoftDeleteRecords: rule.canSoftDeleteRecords && hasAiAccess,
        canDestroyRecords: rule.canDestroyRecords && hasAiAccess,
        predicates,
        predicateGroups: rowLevelPermissionPredicateGroups.filter(
          ({ rowLevelPermissionRuleId }) =>
            rowLevelPermissionRuleId === rule.id,
        ),
        ...(isWorkflowObject
          ? NO_FIELDS
          : buildUnreadableAndUneditableFields({
              objectMetadata,
              fieldPermissions: fieldPermissions.filter(
                ({ rowLevelPermissionRuleId }) =>
                  rowLevelPermissionRuleId === rule.id,
              ),
              resolveMorphRelationPermissionFieldIds,
              resolveSearchVectorPermissionFieldIds,
              isLabelIdentifierAlwaysReadable: false,
            })),
      }));

    const objectFieldPermissions = fieldPermissions.filter(
      (fieldPermission) =>
        fieldPermission.objectMetadataId === objectMetadataId &&
        !isDefined(fieldPermission.rowLevelPermissionRuleId),
    );

    objects[objectMetadataId] = buildObjectRecordsPermissions({
      objectFields: isWorkflowObject
        ? NO_FIELDS
        : {
            ...buildUnreadableAndUneditableFields({
              objectMetadata,
              fieldPermissions: objectFieldPermissions,
              resolveMorphRelationPermissionFieldIds,
              resolveSearchVectorPermissionFieldIds,
              isLabelIdentifierAlwaysReadable: true,
            }),
            ...buildUnreadableNestedFields({
              fieldPermissions: objectFieldPermissions,
              resolveSearchVectorPermissionFieldIds,
            }),
          },
      objectRecordsAccess: {
        canCreate: objectRecordsAccess.canCreate && hasAiAccess,
        canRead: objectRecordsAccess.canRead && hasAiAccess,
        canUpdate: objectRecordsAccess.canUpdate && hasAiAccess,
        canSoftDelete: objectRecordsAccess.canSoftDelete && hasAiAccess,
        canDestroy: objectRecordsAccess.canDestroy && hasAiAccess,
      },
      rowLevelRecordsPermissions,
    });
  }

  return {
    canReadAllRecords: roleDefinition.canReadAllObjectRecords,
    canUpdateAllRecords: roleDefinition.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords: roleDefinition.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords: roleDefinition.canDestroyAllObjectRecords,
    objects,
  };
};
