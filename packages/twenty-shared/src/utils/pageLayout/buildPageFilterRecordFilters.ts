import { FieldMetadataType } from '@/types/FieldMetadataType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { isRecordFilterValueValid } from '@/utils/filter/isRecordFilterValueValid';
import { type RecordFilter } from '@/utils/filter/turnRecordFilterGroupIntoGqlOperationFilter';
import { arrayOfStringsOrVariablesSchema } from '@/utils/filter/utils/validation-schemas/arrayOfStringsOrVariablesSchema';
import {
  instantFilterValueSchema,
  plainDateFilterValueSchema,
} from '@/utils/filter/utils/validation-schemas/filterValueScalarSchemas';
import { isDefined } from '@/utils/validation/isDefined';

// A select page filter offers IS / IS_NOT; multi-select fields express the same match as CONTAINS / DOES_NOT_CONTAIN.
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
  fieldType: FieldMetadataType;
  // Option values of a bound select field: options it lacks are dropped, since its enum column cannot compare them.
  optionValues?: string[];
};

type PageFilterValue = {
  pageLayoutFilterId: string;
  operand: ViewFilterOperand;
  value: string;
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

  if (!isDefined(optionValues) || !isDefined(chosenOptions)) {
    return [{ ...field, operand: fieldOperand, value }];
  }

  // An empty option stands for "No value", which every select field can match.
  const knownOptions = chosenOptions.filter(
    (option: string) => option === '' || optionValues.includes(option),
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
  return [
    { ...field, operand: ViewFilterOperand.IS_EMPTY, value: '' },
    { ...field, operand: ViewFilterOperand.IS_NOT_EMPTY, value: '' },
  ];
};

export const buildPageFilterRecordFilters = ({
  bindings,
  values,
  timeZone,
}: {
  bindings: PageFilterBinding[];
  values: PageFilterValue[];
  timeZone: string;
}) =>
  bindings.flatMap<Omit<RecordFilter, 'id'>>(
    ({
      pageLayoutFilterId,
      fieldMetadataId,
      relationTargetFieldMetadataId,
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
        operand !== ViewFilterOperand.IS_AFTER &&
        operand !== ViewFilterOperand.IS_BEFORE
      ) {
        return [
          { fieldMetadataId, relationTargetFieldMetadataId, operand, value },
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
