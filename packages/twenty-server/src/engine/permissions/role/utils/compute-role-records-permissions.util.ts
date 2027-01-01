import {
  buildRecordsPermissions,
  type RecordsPermissions,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type RowLevelPermissionPredicate,
  type RowLevelPermissionPredicateGroup,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import { canRlsRuleAccessOperation, isDefined } from 'twenty-shared/utils';

import { type FieldPermissionEntity } from 'src/engine/metadata-modules/object-permission/field-permission/field-permission.entity';
import { type ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { type ObjectPermissionEntity } from 'src/engine/metadata-modules/object-permission/object-permission.entity';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type RowLevelPermissionRuleEntity } from 'src/engine/metadata-modules/row-level-permission-predicate/entities/row-level-permission-rule.entity';
import { buildRowLevelRuleOperations } from 'src/engine/permissions/internal/role/utils/build-row-level-rule-operations.util';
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
  isPermissionFlagGranted: (permissionFlag: TwentyPermissionFlag) => boolean;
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

const resolveObjectRecordsAccess = ({
  objectMetadata: { id: objectMetadataId, isSystem, universalIdentifier },
  roleDefinition,
}: {
  objectMetadata: Pick<
    ObjectMetadataEntity,
    'id' | 'isSystem' | 'universalIdentifier'
  >;
  roleDefinition: RoleDefinitionForRecordsPermissions;
}): RecordsPermissions => {
  const {
    isPermissionFlagGranted,
    objectPermissions,
    areSystemObjectsReadableByDefault = false,
  } = roleDefinition;

  if (
    WORKFLOW_STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.includes(universalIdentifier)
  ) {
    return {
      canCreateAllRecords: isPermissionFlagGranted(
        ItemPermissionFlag.WORKFLOW_RUN,
      ),
      canReadAllRecords: isPermissionFlagGranted(
        ItemPermissionFlag.WORKFLOW_READ,
      ),
      canUpdateAllRecords: isPermissionFlagGranted(
        ItemPermissionFlag.WORKFLOW_UPDATE,
      ),
      canSoftDeleteAllRecords: isPermissionFlagGranted(
        ItemPermissionFlag.WORKFLOW_DELETE,
      ),
      canDestroyAllRecords: isPermissionFlagGranted(
        ItemPermissionFlag.WORKFLOW_DELETE,
      ),
    };
  }

  if (
    universalIdentifier === STANDARD_OBJECTS.workspaceMember.universalIdentifier
  ) {
    return buildRecordsPermissions(
      (action) =>
        action === 'canReadAllRecords' ||
        isPermissionFlagGranted(PermissionFlagType.WORKSPACE_MEMBERS),
    );
  }

  const objectPermissionOverride = objectPermissions.find(
    (objectPermission) =>
      objectPermission.objectMetadataId === objectMetadataId,
  );

  return {
    canCreateAllRecords:
      objectPermissionOverride?.canCreateObjectRecords ??
      roleDefinition.canCreateAllObjectRecords,
    canReadAllRecords:
      objectPermissionOverride?.canReadObjectRecords ??
      (roleDefinition.canReadAllObjectRecords ||
        (isSystem && areSystemObjectsReadableByDefault)),
    canUpdateAllRecords:
      objectPermissionOverride?.canUpdateObjectRecords ??
      roleDefinition.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords:
      objectPermissionOverride?.canSoftDeleteObjectRecords ??
      roleDefinition.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords:
      objectPermissionOverride?.canDestroyObjectRecords ??
      roleDefinition.canDestroyAllObjectRecords,
  };
};

const buildUnreadableAndUneditableFields = ({
  objectMetadata,
  fieldPermissions,
  resolveMorphRelationPermissionFieldIds,
  isLabelIdentifierAlwaysReadable,
}: {
  objectMetadata: Pick<ObjectMetadataEntity, 'labelIdentifierFieldMetadataId'>;
  fieldPermissions: RoleDefinitionForRecordsPermissions['fieldPermissions'];
  resolveMorphRelationPermissionFieldIds: (fieldMetadataId: string) => string[];
  isLabelIdentifierAlwaysReadable: boolean;
}): { unreadableFields: string[]; uneditableFields: string[] } => {
  const unreadableFields = new Set<string>();
  const uneditableFields = new Set<string>();

  for (const fieldPermission of fieldPermissions) {
    const isUnreadable =
      isDefined(fieldPermission.canReadFieldValue) &&
      !fieldPermission.canReadFieldValue &&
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

      if (
        isUnreadable ||
        (isDefined(fieldPermission.canUpdateFieldValue) &&
          !fieldPermission.canUpdateFieldValue)
      ) {
        uneditableFields.add(restrictedFieldId);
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

export const computeRoleRecordsPermissions = ({
  roleDefinition,
  objectMetadataCollection,
  resolveMorphRelationPermissionFieldIds,
}: {
  roleDefinition: RoleDefinitionForRecordsPermissions;
  objectMetadataCollection: Pick<
    ObjectMetadataEntity,
    'id' | 'isSystem' | 'universalIdentifier' | 'labelIdentifierFieldMetadataId'
  >[];
  resolveMorphRelationPermissionFieldIds: (fieldMetadataId: string) => string[];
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
        STANDARD_OBJECTS.inboxThread.universalIdentifier ||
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
        ...buildRowLevelRuleOperations(
          (operationType) =>
            hasAiAccess && canRlsRuleAccessOperation({ rule, operationType }),
        ),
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
              isLabelIdentifierAlwaysReadable: false,
            })),
      }));

    const objectFieldPermissions = fieldPermissions.filter(
      (fieldPermission) =>
        fieldPermission.objectMetadataId === objectMetadataId &&
        !isDefined(fieldPermission.rowLevelPermissionRuleId),
    );

    objects[objectMetadataId] = {
      ...buildRecordsPermissions(
        (action) => hasAiAccess && objectRecordsAccess[action],
      ),
      ...(isWorkflowObject
        ? NO_FIELDS
        : {
            ...buildUnreadableAndUneditableFields({
              objectMetadata,
              fieldPermissions: objectFieldPermissions,
              resolveMorphRelationPermissionFieldIds,
              isLabelIdentifierAlwaysReadable: true,
            }),
            unreadableNestedFields: objectFieldPermissions.flatMap(
              ({ fieldMetadataId, sourceFieldMetadataId }) =>
                isDefined(sourceFieldMetadataId)
                  ? [{ fieldMetadataId, sourceFieldMetadataId }]
                  : [],
            ),
          }),
      ...(rowLevelRecordsPermissions.length > 0 && {
        rowLevelRecordsPermissions,
      }),
    };
  }

  return {
    canReadAllRecords: roleDefinition.canReadAllObjectRecords,
    canUpdateAllRecords: roleDefinition.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords: roleDefinition.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords: roleDefinition.canDestroyAllObjectRecords,
    objects,
  };
};
