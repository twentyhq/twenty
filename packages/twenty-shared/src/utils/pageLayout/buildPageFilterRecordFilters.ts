import { RATING_VALUES } from '@/constants/RatingValues';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type FirstDayOfTheWeek } from '@/types/FirstDayOfTheWeek';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { getRelativeDateFilterStringified } from '@/utils/filter/dates/utils/getRelativeDateFilterStringified';
import { relativeDateFilterStringifiedSchema } from '@/utils/filter/dates/utils/relativeDateFilterStringifiedSchema';
import { isRecordFilterValueValid } from '@/utils/filter/isRecordFilterValueValid';
import { isExpectedSubFieldName } from '@/utils/filter/utils/isExpectedSubFieldName';
import { type RecordFilter } from '@/utils/filter/turnRecordFilterGroupIntoGqlOperationFilter';
import {
  convertGreaterThanOrEqualRatingToArrayOfRatingValues,
  convertLessThanOrEqualRatingToArrayOfRatingValues,
  convertRatingToRatingValue,
} from '@/utils/filter/utils/fieldRatingConvertors';
import { arrayOfStringsOrVariablesSchema } from '@/utils/filter/utils/validation-schemas/arrayOfStringsOrVariablesSchema';
import {
  instantFilterValueSchema,
  numericFilterValueSchema,
  plainDateFilterValueSchema,
} from '@/utils/filter/utils/validation-schemas/filterValueScalarSchemas';
import { isDefined } from '@/utils/validation/isDefined';

const MULTI_SELECT_OPERAND_BY_SELECT_OPERAND: Partial<
  Record<ViewFilterOperand, ViewFilterOperand>
> = {
  [ViewFilterOperand.IS]: ViewFilterOperand.CONTAINS,
  [ViewFilterOperand.IS_NOT]: ViewFilterOperand.DOES_NOT_CONTAIN,
};

type PageFilterBinding = {
  pageLayoutFilterId: string;
  fieldMetadataId: string;
  relationTargetFieldMetadataId?: string | null;
  subFieldName?: string | null;
  fieldType: FieldMetadataType;
  // Option values of a bound select field, null for other fields: options it lacks are dropped, since its enum column cannot compare them.
  optionValues: string[] | null;
};

type PageFilterValue = {
  pageLayoutFilterId: string;
  operand: ViewFilterOperand;
  value: string;
};

const buildMatchNothingRecordFilters = (
  field: Pick<
    RecordFilter,
    'fieldMetadataId' | 'relationTargetFieldMetadataId'
  >,
): Omit<RecordFilter, 'id'>[] => [
  { ...field, operand: ViewFilterOperand.IS_EMPTY, value: '' },
  { ...field, operand: ViewFilterOperand.IS_NOT_EMPTY, value: '' },
];

// A rating column is an enum, so a number outside its scores cannot be compared.
const hasMatchingRatingScore = ({
  operand,
  value,
}: Pick<PageFilterValue, 'operand' | 'value'>) => {
  const rating = numericFilterValueSchema.safeParse(value).data;

  if (!isDefined(rating)) {
    return false;
  }

  switch (operand) {
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return isNonEmptyArray(
        convertGreaterThanOrEqualRatingToArrayOfRatingValues(rating),
      );
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return isNonEmptyArray(
        convertLessThanOrEqualRatingToArrayOfRatingValues(rating),
      );
    case ViewFilterOperand.IS:
      return RATING_VALUES.some(
        (ratingValue) => ratingValue === convertRatingToRatingValue(rating),
      );
    default:
      return true;
  }
};

const getViewerRelativeDateValue = ({
  value,
  timeZone,
  firstDayOfTheWeek,
}: {
  value: string;
  timeZone: string;
  firstDayOfTheWeek: FirstDayOfTheWeek;
}) => {
  const relativeDateFilter =
    relativeDateFilterStringifiedSchema.safeParse(value).data;

  if (!isDefined(relativeDateFilter)) {
    return value;
  }

  return getRelativeDateFilterStringified({
    ...relativeDateFilter,
    timezone: timeZone,
    firstDayOfTheWeek,
  });
};

const buildSelectPageFilterRecordFilters = ({
  fieldMetadataId,
  relationTargetFieldMetadataId,
  fieldType,
  optionValues,
  operand,
  value,
}: Omit<PageFilterBinding, 'pageLayoutFilterId'> &
  Omit<PageFilterValue, 'pageLayoutFilterId'>): Omit<RecordFilter, 'id'>[] => {
  const field = { fieldMetadataId, relationTargetFieldMetadataId };
  const fieldOperand =
    fieldType === FieldMetadataType.MULTI_SELECT
      ? (MULTI_SELECT_OPERAND_BY_SELECT_OPERAND[operand] ?? operand)
      : operand;
  const chosenOptions = arrayOfStringsOrVariablesSchema.safeParse(value).data;

  if (!isDefined(chosenOptions)) {
    return [{ ...field, operand: fieldOperand, value }];
  }

  // An empty option stands for "No value", which every select field can match.
  const knownOptions = chosenOptions.filter(
    (option: string) => option === '' || (optionValues ?? []).includes(option),
  );

  if (knownOptions.length > 0) {
    return [
      { ...field, operand: fieldOperand, value: JSON.stringify(knownOptions) },
    ];
  }

  if (operand === ViewFilterOperand.IS_NOT) {
    // Excluding any option already leaves out empty select values, so keep doing so; multi-select keeps them.
    return fieldType === FieldMetadataType.SELECT
      ? [{ ...field, operand: ViewFilterOperand.IS_NOT_EMPTY, value: '' }]
      : [];
  }

  // No record holds an option its field lacks: empty and not empty together match nothing.
  return buildMatchNothingRecordFilters(field);
};

export const buildPageFilterRecordFilters = ({
  bindings,
  values,
  timeZone,
  firstDayOfTheWeek,
}: {
  bindings: PageFilterBinding[];
  values: PageFilterValue[];
  timeZone: string;
  firstDayOfTheWeek: FirstDayOfTheWeek;
}) =>
  bindings.flatMap<Omit<RecordFilter, 'id'>>(
    ({
      pageLayoutFilterId,
      fieldMetadataId,
      relationTargetFieldMetadataId,
      subFieldName,
      fieldType,
      optionValues,
    }) => {
      const pageFilterValue = values.find(
        (value) => value.pageLayoutFilterId === pageLayoutFilterId,
      );

      if (!isDefined(pageFilterValue)) {
        return [];
      }

      const { operand, value } = pageFilterValue;

      if (!isRecordFilterValueValid({ operand, value })) {
        return [];
      }

      if (
        fieldType === FieldMetadataType.SELECT ||
        fieldType === FieldMetadataType.MULTI_SELECT
      ) {
        return buildSelectPageFilterRecordFilters({
          fieldMetadataId,
          relationTargetFieldMetadataId,
          fieldType,
          optionValues,
          operand,
          value,
        });
      }

      if (
        fieldType === FieldMetadataType.RATING &&
        !hasMatchingRatingScore({ operand, value })
      ) {
        return buildMatchNothingRecordFilters({
          fieldMetadataId,
          relationTargetFieldMetadataId,
        });
      }

      // The phone compiler drops a value without a digit, which would leave the chart unfiltered.
      const isPhoneValueWithoutDigit =
        fieldType === FieldMetadataType.PHONES && !/[0-9]/.test(value);

      if (isPhoneValueWithoutDigit && operand === ViewFilterOperand.CONTAINS) {
        return buildMatchNothingRecordFilters({
          fieldMetadataId,
          relationTargetFieldMetadataId,
        });
      }

      if (
        isPhoneValueWithoutDigit &&
        operand === ViewFilterOperand.DOES_NOT_CONTAIN
      ) {
        return [];
      }

      if (operand === ViewFilterOperand.IS_RELATIVE) {
        return [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            operand,
            value: getViewerRelativeDateValue({
              value,
              timeZone,
              firstDayOfTheWeek,
            }),
          },
        ];
      }

      if (
        operand !== ViewFilterOperand.IS_AFTER &&
        operand !== ViewFilterOperand.IS_BEFORE
      ) {
        return [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            subFieldName: isExpectedSubFieldName(
              FieldMetadataType.ACTOR,
              'workspaceMemberId',
              subFieldName,
            )
              ? subFieldName
              : undefined,
            operand,
            value,
          },
        ];
      }

      const instant = instantFilterValueSchema.safeParse(value).data;
      const plainDate = plainDateFilterValueSchema.safeParse(value).data;

      if (isDefined(instant)) {
        return [
          {
            fieldMetadataId,
            relationTargetFieldMetadataId,
            operand,
            value:
              fieldType === FieldMetadataType.DATE
                ? instant.toZonedDateTimeISO(timeZone).toPlainDate().toString()
                : value,
          },
        ];
      }

      if (!isDefined(plainDate)) {
        return [];
      }

      return [
        {
          fieldMetadataId,
          relationTargetFieldMetadataId,
          operand,
          value:
            fieldType === FieldMetadataType.DATE_TIME
              ? plainDate.toZonedDateTime(timeZone).toInstant().toString()
              : value,
        },
      ];
    },
  );
