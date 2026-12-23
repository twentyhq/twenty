import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';
import { getCategoryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCategoryFilterDisplayValue';
import { isFilterOnCategorySubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnCategorySubField';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Temporal } from 'temporal-polyfill';

import { useGetFieldMetadataItemByIdOrThrow } from '@/object-metadata/hooks/useGetFieldMetadataItemById';
import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { useGetDateTimeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateTimeFilterDisplayValue';
import { getActorSourceFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getActorSourceFilterDisplayValue';
import { getActorSourceMultiSelectOptions } from '@/object-record/object-filter-dropdown/utils/getActorSourceMultiSelectOptions';
import { getCountryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCountryFilterDisplayValue';
import { getCurrencyFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCurrencyFilterDisplayValue';
import { getRelativeDateDisplayValue } from '@/object-record/object-filter-dropdown/utils/getRelativeDateDisplayValue';
import { isFilterOnActorSourceSubField } from '@/object-record/object-filter-dropdown/utils/isFilterOnActorSourceSubField';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { getTimezoneAbbreviationForZonedDateTime } from '@/ui/input/components/internal/date/utils/getTimeZoneAbbreviationForZonedDateTime';
import { useCurrencies } from '@/ui/input/components/internal/hooks/useCurrencies';
import { isStandaloneVariableString } from 'twenty-shared/workflow';

import {
  RecordFilterOperand,
  FieldMetadataType,
  type Nullable,
} from 'twenty-shared/types';
import {
  isDefined,
  isEmptinessOperand,
  isExpectedSubFieldName,
  parseJson,
  relativeDateFilterStringifiedSchema,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

// TODO: finish the implementation of this hook to obtain filter display value and remove deprecated display value property
export const useGetRecordFilterDisplayValue = () => {
  const { t } = useLingui();
  const { isSystemTimezone, userTimezone } = useUserTimezone();

  const { getDateTimeFilterDisplayValue } = useGetDateTimeFilterDisplayValue();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();

  const { getFieldMetadataItemByIdOrThrow } =
    useGetFieldMetadataItemByIdOrThrow();

  const currencies = useCurrencies();

  const getRecordFilterDisplayValue = (
    recordFilter?: Nullable<RecordFilter>,
  ) => {
    if (!isDefined(recordFilter)) {
      return '';
    }

    const filterValue = recordFilter.value;

    if (isStandaloneVariableString(filterValue)) {
      return filterValue;
    }

    const filterType = recordFilter.type;

    const operandIsEmptiness = isEmptinessOperand(recordFilter.operand);
    const recordFilterIsEmpty = isRecordFilterConsideredEmpty(recordFilter);

    const nowInZonedDateTime = Temporal.Now.zonedDateTimeISO(userTimezone);

    const shouldDisplayTimeZoneAbbreviation = !isSystemTimezone;
    const timeZoneAbbreviation =
      getTimezoneAbbreviationForZonedDateTime(nowInZonedDateTime);

    if (filterType === 'DATE') {
      switch (recordFilter.operand) {
        case RecordFilterOperand.IS:
        case RecordFilterOperand.IS_AFTER:
        case RecordFilterOperand.IS_BEFORE: {
          if (!isDefined(recordFilter.value)) {
            return '';
          }

          const plainDate = Temporal.PlainDate.from(recordFilter.value);

          const { displayValue } = getDateFilterDisplayValue(
            plainDate.toZonedDateTime(userTimezone),
          );

          return `${displayValue}`;
        }
        case RecordFilterOperand.IS_BETWEEN:
          return getDateRangeFilterDisplayValue(recordFilter.value);
        case RecordFilterOperand.IS_RELATIVE: {
          const relativeDateFilter =
            relativeDateFilterStringifiedSchema.safeParse(recordFilter.value);

          if (!relativeDateFilter.success) {
            return ``;
          }

          const relativeDateDisplayValue = getRelativeDateDisplayValue(
            relativeDateFilter.data,
            shouldDisplayTimeZoneAbbreviation,
          );

          return ` ${relativeDateDisplayValue}`;
        }
        case RecordFilterOperand.IS_TODAY:
          return shouldDisplayTimeZoneAbbreviation
            ? `(${timeZoneAbbreviation})`
            : '';
        case RecordFilterOperand.IS_IN_FUTURE:
        case RecordFilterOperand.IS_IN_PAST:
          return '';
        default:
          return ` ${recordFilter.displayValue}`;
      }
    } else if (recordFilter.type === 'DATE_TIME') {
      switch (recordFilter.operand) {
        case RecordFilterOperand.IS: {
          if (!isNonEmptyString(recordFilter.value)) {
            return '';
          }

          const zonedDateTime = recordFilter.value.includes(doNotTranslate('T'))
            ? Temporal.Instant.from(recordFilter.value).toZonedDateTimeISO(
                userTimezone,
              )
            : Temporal.PlainDate.from(recordFilter.value).toZonedDateTime(
                userTimezone,
              );

          const { displayValue } = getDateFilterDisplayValue(zonedDateTime);

          return `${displayValue}`;
        }
        case RecordFilterOperand.IS_AFTER:
        case RecordFilterOperand.IS_BEFORE: {
          if (!isNonEmptyString(recordFilter.value)) {
            return '';
          }

          const zonedDateTime = Temporal.Instant.from(
            recordFilter.value,
          ).toZonedDateTimeISO(userTimezone);

          const { displayValue } = getDateTimeFilterDisplayValue(zonedDateTime);

          return `${displayValue}`;
        }
        case RecordFilterOperand.IS_BETWEEN:
          return getDateRangeFilterDisplayValue(recordFilter.value);
        case RecordFilterOperand.IS_RELATIVE: {
          const relativeDateFilter =
            relativeDateFilterStringifiedSchema.safeParse(recordFilter.value);

          if (!relativeDateFilter.success) {
            return ``;
          }

          const relativeDateDisplayValue = getRelativeDateDisplayValue(
            relativeDateFilter.data,
            shouldDisplayTimeZoneAbbreviation,
          );

          return `${relativeDateDisplayValue}`;
        }
        case RecordFilterOperand.IS_TODAY:
          return shouldDisplayTimeZoneAbbreviation
            ? `(${timeZoneAbbreviation})`
            : '';
        case RecordFilterOperand.IS_IN_FUTURE:
        case RecordFilterOperand.IS_IN_PAST:
          return '';
        default:
          return `${recordFilter.displayValue}`;
      }
    } else if (
      recordFilter.type === 'SELECT' ||
      recordFilter.type === 'MULTI_SELECT'
    ) {
      const valueArray = parseJson<string[]>(recordFilter.value);

      if (!Array.isArray(valueArray)) {
        return '';
      }

      const { fieldMetadataItem } = getFieldMetadataItemByIdOrThrow(
        recordFilter.relationTargetFieldMetadataId ??
          recordFilter.fieldMetadataId,
      );

      const fieldMetadataItemOptions = fieldMetadataItem.options;

      const optionLabels = valueArray.map((value) =>
        value === ''
          ? t`No value`
          : fieldMetadataItemOptions?.find((option) => option.value === value)
              ?.label,
      );

      return `${optionLabels.join(', ')}`;
    }

    if (
      !operandIsEmptiness &&
      !recordFilterIsEmpty &&
      filterType === 'ACTOR' &&
      isFilterOnActorSourceSubField(recordFilter.subFieldName)
    ) {
      const sourceIds = parseJson<string[]>(recordFilter.value);

      if (Array.isArray(sourceIds)) {
        const selectedSourceOptions = getActorSourceMultiSelectOptions(
          sourceIds,
        ).filter((sourceOption) => sourceOption.isSelected);

        if (selectedSourceOptions.length === sourceIds.length) {
          return getActorSourceFilterDisplayValue(
            selectedSourceOptions.map((sourceOption) => sourceOption.name),
          );
        }
      }
    }

    if (
      !operandIsEmptiness &&
      !recordFilterIsEmpty &&
      filterType === 'CURRENCY' &&
      isExpectedSubFieldName(
        FieldMetadataType.CURRENCY,
        'currencyCode',
        recordFilter.subFieldName,
      )
    ) {
      const currencyCodes = parseJson<string[]>(recordFilter.value);

      if (Array.isArray(currencyCodes)) {
        return getCurrencyFilterDisplayValue(
          currencies
            .filter((currency) => currencyCodes.includes(currency.value))
            .map((currency) => currency.label),
        );
      }
    }

    if (
      !operandIsEmptiness &&
      !recordFilterIsEmpty &&
      (filterType === 'PHONES' || filterType === 'EMAILS') &&
      isFilterOnCategorySubField(recordFilter.subFieldName)
    ) {
      const selectedCategoryValues = parseJson<string[]>(recordFilter.value);

      if (Array.isArray(selectedCategoryValues)) {
        return getCategoryFilterDisplayValue({
          categories: getFieldMetadataItemCategories(
            getFieldMetadataItemByIdOrThrow(recordFilter.fieldMetadataId)
              .fieldMetadataItem,
          ),
          selectedCategoryValues,
        });
      }
    }

    const countryNames = isExpectedSubFieldName(
      FieldMetadataType.ADDRESS,
      'addressCountry',
      recordFilter.subFieldName,
    )
      ? parseJson<string[]>(recordFilter.value)
      : null;

    if (
      !operandIsEmptiness &&
      !recordFilterIsEmpty &&
      Array.isArray(countryNames)
    ) {
      return getCountryFilterDisplayValue(countryNames);
    }

    if (filterType === 'BOOLEAN' && filterValue === 'true') {
      return t`True`;
    }

    if (filterType === 'BOOLEAN' && filterValue === 'false') {
      return t`False`;
    }

    if (!operandIsEmptiness && !recordFilterIsEmpty) {
      return `${recordFilter.displayValue}`;
    }

    if (operandIsEmptiness) {
      return ``;
    }

    return recordFilter.displayValue;
  };

  return {
    getRecordFilterDisplayValue,
  };
};
