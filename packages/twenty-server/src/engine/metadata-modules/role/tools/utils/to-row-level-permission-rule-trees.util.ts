import { isDefined } from 'twenty-shared/utils';

import { type FieldPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/field-permission.dto';
import { type RowLevelPermissionPredicateGroupDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate-group.dto';
import { type RowLevelPermissionPredicateDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-predicate.dto';
import { type RowLevelPermissionRuleDTO } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/row-level-permission-rule.dto';

type MetadataNameResolvers = {
  findObjectName: (objectMetadataId: string) => string | undefined;
  findFieldName: (fieldMetadataId: string) => string | undefined;
};

const byPosition = (
  left: { positionInRowLevelPermissionPredicateGroup?: number | null },
  right: { positionInRowLevelPermissionPredicateGroup?: number | null },
) =>
  (left.positionInRowLevelPermissionPredicateGroup ?? 0) -
  (right.positionInRowLevelPermissionPredicateGroup ?? 0);

const withFieldName = ({
  key,
  fieldMetadataId,
  findFieldName,
}: {
  key: string;
  fieldMetadataId: string | null | undefined;
  findFieldName: MetadataNameResolvers['findFieldName'];
}) =>
  isDefined(fieldMetadataId)
    ? {
        [`${key}MetadataId`]: fieldMetadataId,
        [`${key}Name`]: findFieldName(fieldMetadataId),
      }
    : {};

const toPredicateNode = ({
  predicate,
  findFieldName,
}: {
  predicate: Pick<
    RowLevelPermissionPredicateDTO,
    | 'id'
    | 'fieldMetadataId'
    | 'operand'
    | 'value'
    | 'subFieldName'
    | 'relationFieldMetadataId'
    | 'workspaceMemberFieldMetadataId'
    | 'workspaceMemberSubFieldName'
    | 'workspaceMemberRelationFieldMetadataId'
    | 'workspaceMemberRelationFilterFieldMetadataId'
    | 'workspaceMemberRelationFilterValues'
    | 'positionInRowLevelPermissionPredicateGroup'
  >;
  findFieldName: MetadataNameResolvers['findFieldName'];
}) => ({
  id: predicate.id,
  ...withFieldName({
    key: 'field',
    fieldMetadataId: predicate.fieldMetadataId,
    findFieldName,
  }),
  ...withFieldName({
    key: 'relationField',
    fieldMetadataId: predicate.relationFieldMetadataId,
    findFieldName,
  }),
  operand: predicate.operand,
  ...(isDefined(predicate.value) ? { value: predicate.value } : {}),
  ...(isDefined(predicate.subFieldName)
    ? { subFieldName: predicate.subFieldName }
    : {}),
  ...withFieldName({
    key: 'workspaceMemberField',
    fieldMetadataId: predicate.workspaceMemberFieldMetadataId,
    findFieldName,
  }),
  ...(isDefined(predicate.workspaceMemberSubFieldName)
    ? { workspaceMemberSubFieldName: predicate.workspaceMemberSubFieldName }
    : {}),
  ...withFieldName({
    key: 'workspaceMemberRelationField',
    fieldMetadataId: predicate.workspaceMemberRelationFieldMetadataId,
    findFieldName,
  }),
  ...withFieldName({
    key: 'workspaceMemberRelationFilterField',
    fieldMetadataId: predicate.workspaceMemberRelationFilterFieldMetadataId,
    findFieldName,
  }),
  ...(isDefined(predicate.workspaceMemberRelationFilterValues)
    ? {
        workspaceMemberRelationFilterValues:
          predicate.workspaceMemberRelationFilterValues,
      }
    : {}),
  position: predicate.positionInRowLevelPermissionPredicateGroup ?? null,
});

type PredicateGroupNode = {
  id: string;
  logicalOperator: RowLevelPermissionPredicateGroupDTO['logicalOperator'];
  position: number | null;
  predicates: ReturnType<typeof toPredicateNode>[];
  predicateGroups: PredicateGroupNode[];
};

// The upsert_row_level_permission_rules input shape plus names, so a rule round-trips; fieldPermissions is read-only
export const toRowLevelPermissionRuleTrees = ({
  rules,
  predicateGroups,
  predicates,
  ruleFieldPermissions,
  findObjectName,
  findFieldName,
}: {
  rules: RowLevelPermissionRuleDTO[];
  predicateGroups: RowLevelPermissionPredicateGroupDTO[];
  predicates: RowLevelPermissionPredicateDTO[];
  ruleFieldPermissions: FieldPermissionDTO[];
} & MetadataNameResolvers) => {
  const ruleIdByPredicateGroupId = new Map(
    predicateGroups.map(({ id, rowLevelPermissionRuleId }) => [
      id,
      rowLevelPermissionRuleId,
    ]),
  );

  const buildChildren = ({
    rowLevelPermissionRuleId,
    parentPredicateGroupId,
  }: {
    rowLevelPermissionRuleId: string;
    parentPredicateGroupId: string | null;
  }): Pick<PredicateGroupNode, 'predicates' | 'predicateGroups'> => ({
    predicates: predicates
      .filter(
        (predicate) =>
          predicate.rowLevelPermissionRuleId === rowLevelPermissionRuleId &&
          (predicate.rowLevelPermissionPredicateGroupId ?? null) ===
            parentPredicateGroupId,
      )
      .sort(byPosition)
      .map((predicate) => toPredicateNode({ predicate, findFieldName })),
    predicateGroups: predicateGroups
      .filter(
        (predicateGroup) =>
          predicateGroup.rowLevelPermissionRuleId ===
            rowLevelPermissionRuleId &&
          (predicateGroup.parentRowLevelPermissionPredicateGroupId ?? null) ===
            parentPredicateGroupId,
      )
      .sort(byPosition)
      .map((predicateGroup) => ({
        id: predicateGroup.id,
        logicalOperator: predicateGroup.logicalOperator,
        position:
          predicateGroup.positionInRowLevelPermissionPredicateGroup ?? null,
        ...buildChildren({
          rowLevelPermissionRuleId,
          parentPredicateGroupId: predicateGroup.id,
        }),
      })),
  });

  return rules.map((rule) => {
    const fieldPermissionsOfRule = ruleFieldPermissions.filter(
      ({ rowLevelPermissionPredicateGroupId }) =>
        isDefined(rowLevelPermissionPredicateGroupId) &&
        ruleIdByPredicateGroupId.get(rowLevelPermissionPredicateGroupId) ===
          rule.id,
    );
    return {
      id: rule.id,
      objectMetadataId: rule.objectMetadataId,
      objectName: findObjectName(rule.objectMetadataId),
      canReadRecords: rule.canReadRecords,
      canCreateRecords: rule.canCreateRecords,
      canUpdateRecords: rule.canUpdateRecords,
      canSoftDeleteRecords: rule.canSoftDeleteRecords,
      canDestroyRecords: rule.canDestroyRecords,
      ...buildChildren({
        rowLevelPermissionRuleId: rule.id,
        parentPredicateGroupId: null,
      }),
      fieldPermissions: fieldPermissionsOfRule.map(
        ({
          rowLevelPermissionPredicateGroupId,
          fieldMetadataId,
          canReadFieldValue,
          canUpdateFieldValue,
        }) => ({
          rowLevelPermissionPredicateGroupId,
          fieldMetadataId,
          fieldName: findFieldName(fieldMetadataId),
          canReadFieldValue,
          canUpdateFieldValue,
        }),
      ),
    };
  });
};
