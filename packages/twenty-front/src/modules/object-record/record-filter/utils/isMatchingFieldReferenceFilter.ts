import {
  type FieldMetadataType,
  type FieldReferenceFilterOperator,
} from 'twenty-shared/types';
import {
  evaluateFieldReferenceFilter,
  isDefined,
  parseFieldReferenceFilterValue,
} from 'twenty-shared/utils';

export const isMatchingFieldReferenceFilter = ({
  value,
  fieldType,
  operator,
  fieldReferenceValue,
  record,
  parentRecord,
  isWithinNegatedFilter,
}: {
  value: unknown;
  fieldType: FieldMetadataType;
  operator: FieldReferenceFilterOperator;
  fieldReferenceValue: string | undefined;
  record: Record<string, unknown>;
  parentRecord: Record<string, unknown> | undefined;
  isWithinNegatedFilter: boolean;
}): boolean => {
  const fieldReference = parseFieldReferenceFilterValue(fieldReferenceValue);
  // The server only accepts a relation that leads back to the parent record
  const referencedRecord = isDefined(fieldReference?.relationFieldName)
    ? parentRecord
    : record;
  const referencedValue = isDefined(fieldReference)
    ? referencedRecord?.[fieldReference.fieldName]
    : undefined;

  // An unfetched field, like a NULL one in SQL, excludes the record even under a negation
  return (
    evaluateFieldReferenceFilter({
      value,
      referencedValue,
      fieldType,
      operator,
    }) ?? isWithinNegatedFilter
  );
};
