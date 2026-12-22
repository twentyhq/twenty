import { useLingui } from '@lingui/react/macro';
import { Temporal } from 'temporal-polyfill';

import { useGetDateFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateFilterDisplayValue';
import { useGetDateRangeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateRangeFilterDisplayValue';
import { useGetDateTimeFilterDisplayValue } from '@/object-record/object-filter-dropdown/hooks/useGetDateTimeFilterDisplayValue';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { getRelativeDateDisplayValue } from '@/object-record/object-filter-dropdown/utils/getRelativeDateDisplayValue';
import { useGetRelativeDateFilterWithUserTimezone } from '@/object-record/record-filter/hooks/useGetRelativeDateFilterWithUserTimezone';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { stringifyRelativeDateFilter } from '@/object-record/record-filter/utils/stringifyRelativeDateFilter';
import { DEFAULT_RELATIVE_DATE_FILTER_VALUE } from 'twenty-shared/constants';
import {
  RecordFilterOperand,
  type FilterableAndTSVectorFieldType,
} from 'twenty-shared/types';
import { stringifyDateRangeFilterValue } from 'twenty-shared/utils';

const activeDatePickerOperands = [
  RecordFilterOperand.IS_BEFORE,
  RecordFilterOperand.IS,
  RecordFilterOperand.IS_AFTER,
];

export const useGetInitialFilterValue = () => {
  const { t } = useLingui();
  const { userTimezone } = useUserTimezone();
  const { getDateFilterDisplayValue } = useGetDateFilterDisplayValue();
  const { getDateTimeFilterDisplayValue } = useGetDateTimeFilterDisplayValue();
  const { getDateRangeFilterDisplayValue } =
    useGetDateRangeFilterDisplayValue();
  const { getRelativeDateFilterWithUserTimezone } =
    useGetRelativeDateFilterWithUserTimezone();

  const getInitialFilterValue = (
    newType: FilterableAndTSVectorFieldType,
    newOperand: RecordFilterOperand,
    alreadyExistingZonedDateTime?: Temporal.ZonedDateTime,
  ): Pick<RecordFilter, 'value' | 'displayValue'> | Record<string, never> => {
    if (newOperand === RecordFilterOperand.IS_RELATIVE) {
      const newRelativeDateFilter = getRelativeDateFilterWithUserTimezone(
        DEFAULT_RELATIVE_DATE_FILTER_VALUE,
      );

      return {
        value: stringifyRelativeDateFilter(newRelativeDateFilter),
        displayValue: getRelativeDateDisplayValue(newRelativeDateFilter),
      };
    }

    if (newOperand === RecordFilterOperand.IS_BETWEEN) {
      const value = stringifyDateRangeFilterValue(
        getDateRangeFilterValueFromDateFilterValue({
          value: alreadyExistingZonedDateTime?.toPlainDate().toString(),
          timeZone: userTimezone,
        }),
      );

      return { value, displayValue: getDateRangeFilterDisplayValue(value) };
    }

    switch (newType) {
      case 'DATE': {
        if (activeDatePickerOperands.includes(newOperand)) {
          const referenceDate =
            alreadyExistingZonedDateTime ??
            Temporal.Now.zonedDateTimeISO(userTimezone);

          const value = referenceDate.toPlainDate().toString();

          const { displayValue } = getDateFilterDisplayValue(referenceDate);

          return { value, displayValue };
        }

        break;
      }
      case 'DATE_TIME': {
        if (activeDatePickerOperands.includes(newOperand)) {
          const referenceDate =
            alreadyExistingZonedDateTime ??
            Temporal.Now.zonedDateTimeISO(userTimezone);

          if (newOperand === RecordFilterOperand.IS) {
            const value = referenceDate.toPlainDate().toString();

            const { displayValue } = getDateFilterDisplayValue(referenceDate);

            return { value, displayValue };
          }

          const value = referenceDate.toInstant().toString();

          const { displayValue } = getDateTimeFilterDisplayValue(referenceDate);

          return { value, displayValue };
        }

        break;
      }
      case 'BOOLEAN': {
        if (newOperand === RecordFilterOperand.IS) {
          return { value: 'false', displayValue: t`False` };
        }

        break;
      }
    }

    return {
      value: '',
      displayValue: '',
    };
  };

  return {
    getInitialFilterValue,
  };
};
