/* @license Enterprise */

import { isString } from '@sniptt/guards';
import {
  type FlattenedRowLevelPermissionPredicateGroupManifest,
  type FlattenedRowLevelPermissionPredicateManifest,
} from 'twenty-shared/application';
import {
  RecordFilterGroupLogicalOperator,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type CompositeFieldSubFieldName } from '@/settings/data-model/types/CompositeFieldSubFieldName';
import { type RulePredicate } from '@/settings/roles/role-permissions/rule-conditions/types/RulePredicate';

type RuleReference = Pick<
  FlattenedRowLevelPermissionPredicateManifest,
  'objectUniversalIdentifier' | 'rowLevelPermissionRuleUniversalIdentifier'
>;

const PREDICATE_OPERAND_TO_VIEW_FILTER_OPERAND: Record<
  RowLevelPermissionPredicateOperand,
  ViewFilterOperand
> = {
  [RowLevelPermissionPredicateOperand.CONTAINS]: ViewFilterOperand.CONTAINS,
  [RowLevelPermissionPredicateOperand.DOES_NOT_CONTAIN]:
    ViewFilterOperand.DOES_NOT_CONTAIN,
  [RowLevelPermissionPredicateOperand.GREATER_THAN_OR_EQUAL]:
    ViewFilterOperand.GREATER_THAN_OR_EQUAL,
  [RowLevelPermissionPredicateOperand.IS]: ViewFilterOperand.IS,
  [RowLevelPermissionPredicateOperand.IS_AFTER]: ViewFilterOperand.IS_AFTER,
  [RowLevelPermissionPredicateOperand.IS_BETWEEN]: ViewFilterOperand.IS_BETWEEN,
  [RowLevelPermissionPredicateOperand.IS_BEFORE]: ViewFilterOperand.IS_BEFORE,
  [RowLevelPermissionPredicateOperand.IS_EMPTY]: ViewFilterOperand.IS_EMPTY,
  [RowLevelPermissionPredicateOperand.IS_IN_FUTURE]:
    ViewFilterOperand.IS_IN_FUTURE,
  [RowLevelPermissionPredicateOperand.IS_IN_PAST]: ViewFilterOperand.IS_IN_PAST,
  [RowLevelPermissionPredicateOperand.IS_NOT]: ViewFilterOperand.IS_NOT,
  [RowLevelPermissionPredicateOperand.IS_NOT_EMPTY]:
    ViewFilterOperand.IS_NOT_EMPTY,
  [RowLevelPermissionPredicateOperand.IS_NOT_NULL]:
    ViewFilterOperand.IS_NOT_NULL,
  [RowLevelPermissionPredicateOperand.IS_RELATIVE]:
    ViewFilterOperand.IS_RELATIVE,
  [RowLevelPermissionPredicateOperand.IS_TODAY]: ViewFilterOperand.IS_TODAY,
  [RowLevelPermissionPredicateOperand.LESS_THAN_OR_EQUAL]:
    ViewFilterOperand.LESS_THAN_OR_EQUAL,
  [RowLevelPermissionPredicateOperand.VECTOR_SEARCH]:
    ViewFilterOperand.VECTOR_SEARCH,
};

const VIEW_FILTER_OPERAND_TO_PREDICATE_OPERAND: Record<
  ViewFilterOperand,
  RowLevelPermissionPredicateOperand
> = {
  [ViewFilterOperand.CONTAINS]: RowLevelPermissionPredicateOperand.CONTAINS,
  [ViewFilterOperand.DOES_NOT_CONTAIN]:
    RowLevelPermissionPredicateOperand.DOES_NOT_CONTAIN,
  [ViewFilterOperand.GREATER_THAN_OR_EQUAL]:
    RowLevelPermissionPredicateOperand.GREATER_THAN_OR_EQUAL,
  [ViewFilterOperand.IS]: RowLevelPermissionPredicateOperand.IS,
  [ViewFilterOperand.IS_AFTER]: RowLevelPermissionPredicateOperand.IS_AFTER,
  [ViewFilterOperand.IS_BETWEEN]: RowLevelPermissionPredicateOperand.IS_BETWEEN,
  [ViewFilterOperand.IS_BEFORE]: RowLevelPermissionPredicateOperand.IS_BEFORE,
  [ViewFilterOperand.IS_EMPTY]: RowLevelPermissionPredicateOperand.IS_EMPTY,
  [ViewFilterOperand.IS_IN_FUTURE]:
    RowLevelPermissionPredicateOperand.IS_IN_FUTURE,
  [ViewFilterOperand.IS_IN_PAST]: RowLevelPermissionPredicateOperand.IS_IN_PAST,
  [ViewFilterOperand.IS_NOT]: RowLevelPermissionPredicateOperand.IS_NOT,
  [ViewFilterOperand.IS_NOT_EMPTY]:
    RowLevelPermissionPredicateOperand.IS_NOT_EMPTY,
  [ViewFilterOperand.IS_NOT_NULL]:
    RowLevelPermissionPredicateOperand.IS_NOT_NULL,
  [ViewFilterOperand.IS_RELATIVE]:
    RowLevelPermissionPredicateOperand.IS_RELATIVE,
  [ViewFilterOperand.IS_TODAY]: RowLevelPermissionPredicateOperand.IS_TODAY,
  [ViewFilterOperand.LESS_THAN_OR_EQUAL]:
    RowLevelPermissionPredicateOperand.LESS_THAN_OR_EQUAL,
  [ViewFilterOperand.VECTOR_SEARCH]:
    RowLevelPermissionPredicateOperand.VECTOR_SEARCH,
};

export const getPredicateValueString = (
  value: RulePredicate['value'],
): string => {
  if (!isDefined(value)) {
    return '';
  }

  return isString(value) ? value : JSON.stringify(value);
};

export const convertPredicateToRecordFilter = (
  predicate: RulePredicate,
  fieldMetadataItem: FieldMetadataItem | undefined,
): RecordFilter | null => {
  if (!isDefined(fieldMetadataItem)) {
    return null;
  }

  const filterType = getFilterTypeFromFieldType(fieldMetadataItem.type);

  const valueString = getPredicateValueString(predicate.value);

  return {
    id: predicate.id,
    fieldMetadataId: predicate.fieldMetadataId,
    value: valueString,
    displayValue: valueString,
    type: filterType,
    operand: PREDICATE_OPERAND_TO_VIEW_FILTER_OPERAND[predicate.operand],
    label: fieldMetadataItem.label,
    subFieldName: predicate.subFieldName as
      | CompositeFieldSubFieldName
      | null
      | undefined,
    recordFilterGroupId:
      predicate.rowLevelPermissionPredicateGroupId ?? undefined,
    positionInRecordFilterGroup:
      predicate.positionInRowLevelPermissionPredicateGroup,
    rlsDynamicValue: isDefined(predicate.workspaceMemberFieldMetadataId)
      ? {
          workspaceMemberFieldMetadataId:
            predicate.workspaceMemberFieldMetadataId,
          workspaceMemberSubFieldName:
            predicate.workspaceMemberSubFieldName ?? null,
          workspaceMemberRelationFieldMetadataId:
            predicate.workspaceMemberRelationFieldMetadataId ?? null,
          workspaceMemberRelationFilterFieldMetadataId:
            predicate.workspaceMemberRelationFilterFieldMetadataId ?? null,
          workspaceMemberRelationFilterValues:
            predicate.workspaceMemberRelationFilterValues ?? null,
        }
      : null,
  };
};

// getPredicateFromManifest keeps the identifier of an unknown field, so it is sent back unchanged
const toOptionalFieldUniversalIdentifier = ({
  fieldMetadataId,
  fieldUniversalIdentifierById,
}: {
  fieldMetadataId: string | null | undefined;
  fieldUniversalIdentifierById: Map<string, string>;
}): string | null =>
  isDefined(fieldMetadataId)
    ? (fieldUniversalIdentifierById.get(fieldMetadataId) ?? fieldMetadataId)
    : null;

export const convertRecordFilterToPredicateManifest = ({
  filter,
  fieldUniversalIdentifierById,
  ...rule
}: {
  filter: RecordFilter;
  fieldUniversalIdentifierById: Map<string, string>;
} & RuleReference): FlattenedRowLevelPermissionPredicateManifest => {
  const dynamicValue = filter.rlsDynamicValue;

  return {
    ...rule,
    universalIdentifier: filter.id,
    predicateGroupUniversalIdentifier: filter.recordFilterGroupId ?? null,
    fieldUniversalIdentifier:
      fieldUniversalIdentifierById.get(filter.fieldMetadataId) ??
      filter.fieldMetadataId,
    relationFieldUniversalIdentifier: null,
    operand: VIEW_FILTER_OPERAND_TO_PREDICATE_OPERAND[filter.operand],
    value: isDefined(dynamicValue) ? null : filter.value || null,
    subFieldName: filter.subFieldName ?? null,
    workspaceMemberFieldUniversalIdentifier: toOptionalFieldUniversalIdentifier(
      {
        fieldMetadataId: dynamicValue?.workspaceMemberFieldMetadataId,
        fieldUniversalIdentifierById,
      },
    ),
    workspaceMemberSubFieldName:
      dynamicValue?.workspaceMemberSubFieldName ?? null,
    workspaceMemberRelationFieldUniversalIdentifier:
      toOptionalFieldUniversalIdentifier({
        fieldMetadataId: dynamicValue?.workspaceMemberRelationFieldMetadataId,
        fieldUniversalIdentifierById,
      }),
    workspaceMemberRelationFilterFieldUniversalIdentifier:
      toOptionalFieldUniversalIdentifier({
        fieldMetadataId:
          dynamicValue?.workspaceMemberRelationFilterFieldMetadataId,
        fieldUniversalIdentifierById,
      }),
    workspaceMemberRelationFilterValues:
      dynamicValue?.workspaceMemberRelationFilterValues ?? null,
    position: filter.positionInRecordFilterGroup ?? null,
  };
};

export const convertPredicateGroupManifestToRecordFilterGroup = (
  predicateGroup: FlattenedRowLevelPermissionPredicateGroupManifest,
): RecordFilterGroup => ({
  id: predicateGroup.universalIdentifier,
  parentRecordFilterGroupId:
    predicateGroup.parentPredicateGroupUniversalIdentifier ?? null,
  logicalOperator:
    RecordFilterGroupLogicalOperator[predicateGroup.logicalOperator],
  positionInRecordFilterGroup: predicateGroup.position ?? null,
});

export const convertRecordFilterGroupToPredicateGroupManifest = ({
  filterGroup,
  ...rule
}: {
  filterGroup: RecordFilterGroup;
} & RuleReference): FlattenedRowLevelPermissionPredicateGroupManifest => ({
  ...rule,
  universalIdentifier: filterGroup.id,
  parentPredicateGroupUniversalIdentifier:
    filterGroup.parentRecordFilterGroupId ?? null,
  logicalOperator:
    RowLevelPermissionPredicateGroupLogicalOperator[
      filterGroup.logicalOperator
    ],
  position: filterGroup.positionInRecordFilterGroup ?? null,
});
