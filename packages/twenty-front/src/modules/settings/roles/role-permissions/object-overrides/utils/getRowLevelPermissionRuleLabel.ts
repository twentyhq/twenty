import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { doesFieldMetadataItemMatchFieldMetadataId } from '@/object-metadata/utils/doesFieldMetadataItemMatchFieldMetadataId';
import { getRelativeDateDisplayValue } from '@/object-record/object-filter-dropdown/utils/getRelativeDateDisplayValue';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { getRLSDynamicValueLabel } from '@/settings/roles/role-permissions/rule-conditions/utils/getRLSDynamicValueLabel';
import { t } from '@lingui/core/macro';
import { isArray, isNonEmptyString, isNumber, isString } from '@sniptt/guards';
import { FieldMetadataType, RecordFilterOperand } from 'twenty-shared/types';
import {
  isDefined,
  mapRLSOperandToRecordFilterOperand,
  resolveRelativeDateFilterStringified,
} from 'twenty-shared/utils';
import { type RowLevelPermissionPredicate } from '~/generated-metadata/graphql';

type RuleLabelFieldMetadataItem = Pick<
  FieldMetadataItem,
  'id' | 'name' | 'label' | 'type' | 'options'
>;

const getRelationValueLabel = ({
  value,
  recordLabelById,
}: {
  value: RowLevelPermissionPredicate['value'];
  recordLabelById?: Map<string, string>;
}) => {
  const recordIds = (isArray(value) ? value : [value]).filter(isNonEmptyString);
  const recordLabels = recordIds.map((recordId) =>
    recordLabelById?.get(recordId),
  );

  if (recordLabels.every(isNonEmptyString)) {
    return recordLabels.join(', ');
  }

  const recordCount = recordIds.length;

  return recordCount === 1 ? t`1 record` : t`${recordCount} records`;
};

const getPredicateValueLabel = ({
  predicate,
  field,
  fieldMetadataItemByIdMap,
  recordLabelById,
  dateValueLabel,
}: {
  predicate: Pick<
    RowLevelPermissionPredicate,
    | 'workspaceMemberFieldMetadataId'
    | 'workspaceMemberSubFieldName'
    | 'workspaceMemberRelationFieldMetadataId'
    | 'workspaceMemberRelationFilterFieldMetadataId'
    | 'workspaceMemberRelationFilterValues'
    | 'value'
    | 'operand'
  >;
  field?: Pick<FieldMetadataItem, 'type'>;
  fieldMetadataItemByIdMap: Map<string, RuleLabelFieldMetadataItem>;
  recordLabelById?: Map<string, string>;
  dateValueLabel?: string;
}) => {
  if (isDefined(predicate.workspaceMemberFieldMetadataId)) {
    const dynamicValueLabel = getRLSDynamicValueLabel({
      dynamicValue: {
        ...predicate,
        workspaceMemberFieldMetadataId:
          predicate.workspaceMemberFieldMetadataId,
      },
      fieldMetadataItemByIdMap,
    });

    return isDefined(dynamicValueLabel) ? t`my ${dynamicValueLabel}` : t`me`;
  }

  if (field?.type === FieldMetadataType.RELATION) {
    return getRelationValueLabel({ value: predicate.value, recordLabelById });
  }

  const relativeDateFilter =
    mapRLSOperandToRecordFilterOperand(predicate.operand) ===
      RecordFilterOperand.IS_RELATIVE && isString(predicate.value)
      ? resolveRelativeDateFilterStringified(predicate.value)
      : null;

  if (isDefined(relativeDateFilter)) {
    return getRelativeDateDisplayValue(relativeDateFilter).toLocaleLowerCase();
  }

  if (isDefined(dateValueLabel)) {
    return dateValueLabel;
  }

  if (isNonEmptyString(predicate.value) || isNumber(predicate.value)) {
    return String(predicate.value);
  }

  return '';
};

export const getRowLevelPermissionRuleLabel = ({
  predicates,
  objectMetadataItem,
  fieldMetadataItemByIdMap = new Map(),
  recordLabelById,
  getDateValueLabel,
}: {
  predicates: RowLevelPermissionPredicate[];
  objectMetadataItem: {
    fields: Pick<
      FieldMetadataItem,
      'id' | 'label' | 'type' | 'relation' | 'morphRelations'
    >[];
  };
  fieldMetadataItemByIdMap?: Map<string, RuleLabelFieldMetadataItem>;
  recordLabelById?: Map<string, string>;
  getDateValueLabel?: (predicate: RowLevelPermissionPredicate) => string;
}) => {
  const [firstPredicate, ...otherPredicates] = predicates;

  if (!isDefined(firstPredicate)) {
    return '';
  }

  const field = objectMetadataItem.fields.find((objectField) =>
    doesFieldMetadataItemMatchFieldMetadataId({
      fieldMetadataItem: objectField,
      fieldMetadataId: firstPredicate.fieldMetadataId,
    }),
  );
  const fieldLabel = field?.label ?? t`Unknown field`;

  const isDateValue =
    isNonEmptyString(firstPredicate.value) &&
    (field?.type === FieldMetadataType.DATE ||
      field?.type === FieldMetadataType.DATE_TIME);

  const operandLabel = getOperandLabel(
    mapRLSOperandToRecordFilterOperand(firstPredicate.operand),
  ).toLocaleLowerCase();

  const firstPredicateLabel = [
    fieldLabel,
    operandLabel,
    getPredicateValueLabel({
      predicate: firstPredicate,
      field,
      fieldMetadataItemByIdMap,
      recordLabelById,
      dateValueLabel: isDateValue
        ? getDateValueLabel?.(firstPredicate)
        : undefined,
    }),
  ]
    .filter(isNonEmptyString)
    .join(' ');

  if (otherPredicates.length === 0) {
    return firstPredicateLabel;
  }

  const otherPredicateCount = otherPredicates.length;

  return t`${firstPredicateLabel} +${otherPredicateCount}`;
};
