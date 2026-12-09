import { FIELD_REFERENCE_FILTER_OPERATORS } from '@/constants/FieldReferenceFilterOperators';
import { type FieldReferenceFilterOperator } from '@/types/RecordGqlOperationFilter';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { isDefined } from '@/utils/validation/isDefined';

const INTEGER_PATTERN = /^-?\d+$/;
const SUB_MILLISECOND_DIGITS_PATTERN = /\.\d{3}(\d{1,3})/;

const compareNumbers = (left: number, right: number) => Math.sign(left - right);

// Postgres keeps microseconds, which Date drops
const getSubMillisecondDigits = (value: string) =>
  Number(
    (SUB_MILLISECOND_DIGITS_PATTERN.exec(value)?.[1] ?? '').padEnd(3, '0'),
  );

const toDateString = (value: unknown) =>
  value instanceof Date ? value.toISOString() : String(value);

const compareDates = (left: string, right: string) => {
  const millisecondComparison = compareNumbers(
    new Date(left).getTime(),
    new Date(right).getTime(),
  );

  if (millisecondComparison !== 0) {
    return millisecondComparison;
  }

  return compareNumbers(
    getSubMillisecondDigits(left),
    getSubMillisecondDigits(right),
  );
};

// Big integers arrive as strings that Number would round
const compareIntegerStrings = (left: string, right: string) => {
  const difference = BigInt(left) - BigInt(right);

  if (difference === BigInt(0)) {
    return 0;
  }

  return difference > BigInt(0) ? 1 : -1;
};

const compareFieldValues = ({
  value,
  referencedValue,
  fieldType,
}: {
  value: unknown;
  referencedValue: unknown;
  fieldType: FieldMetadataType;
}) => {
  if (
    fieldType === FieldMetadataType.DATE ||
    fieldType === FieldMetadataType.DATE_TIME
  ) {
    return compareDates(toDateString(value), toDateString(referencedValue));
  }

  const valueString = String(value);
  const referencedValueString = String(referencedValue);

  if (
    INTEGER_PATTERN.test(valueString) &&
    INTEGER_PATTERN.test(referencedValueString)
  ) {
    return compareIntegerStrings(valueString, referencedValueString);
  }

  return compareNumbers(Number(value), Number(referencedValue));
};

export const evaluateFieldReferenceFilter = ({
  value,
  referencedValue,
  fieldType,
  operator,
}: {
  value: unknown;
  referencedValue: unknown;
  fieldType: FieldMetadataType;
  operator: FieldReferenceFilterOperator;
}): boolean | null => {
  if (!isDefined(value) || !isDefined(referencedValue)) {
    return null;
  }

  const comparison = compareFieldValues({ value, referencedValue, fieldType });

  switch (FIELD_REFERENCE_FILTER_OPERATORS[operator]) {
    case 'gt':
      return comparison > 0;
    case 'gte':
      return comparison >= 0;
    case 'lt':
      return comparison < 0;
    case 'lte':
      return comparison <= 0;
  }
};
