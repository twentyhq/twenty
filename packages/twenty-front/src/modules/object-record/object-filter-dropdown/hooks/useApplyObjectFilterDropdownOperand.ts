import { isNonEmptyString } from '@sniptt/guards';
import { Temporal } from 'temporal-polyfill';

import { useUpsertObjectFilterDropdownCurrentFilter } from '@/object-record/object-filter-dropdown/hooks/useUpsertObjectFilterDropdownCurrentFilter';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { useCreateEmptyRecordFilterFromFieldMetadataItem } from '@/object-record/record-filter/hooks/useCreateEmptyRecordFilterFromFieldMetadataItem';
import { useGetRelativeDateFilterWithUserTimezone } from '@/object-record/record-filter/hooks/useGetRelativeDateFilterWithUserTimezone';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { RecordFilterOperand } from 'twenty-shared/types';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { stringifyRelativeDateFilter } from '@/views/view-filter-value/utils/stringifyRelativeDateFilter';

import { DEFAULT_RELATIVE_DATE_FILTER_VALUE } from 'twenty-shared/constants';
import {
  dateRangeFilterValueSchema,
  isDefined,
  relativeDateFilterStringifiedSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export const useApplyObjectFilterDropdownOperand = () => {
  const { userTimezone } = useUserTimezone();
  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const setSelectedOperandInDropdown = useSetAtomComponentState(
    selectedOperandInDropdownComponentState,
  );

  const objectFilterDropdownFilterHasBeenCreated = isDefined(
    objectFilterDropdownCurrentRecordFilter,
  );

  const fieldMetadataItemUsedInDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
  );

  const { upsertObjectFilterDropdownCurrentFilter } =
    useUpsertObjectFilterDropdownCurrentFilter();

  const { createEmptyRecordFilterFromFieldMetadataItem } =
    useCreateEmptyRecordFilterFromFieldMetadataItem();

  const { getRelativeDateFilterWithUserTimezone } =
    useGetRelativeDateFilterWithUserTimezone();

  const applyObjectFilterDropdownOperand = (
    newOperand: RecordFilterOperand,
  ) => {
    const isValuelessOperand = [
      RecordFilterOperand.IS_EMPTY,
      RecordFilterOperand.IS_NOT_EMPTY,
      RecordFilterOperand.IS_IN_PAST,
      RecordFilterOperand.IS_IN_FUTURE,
      RecordFilterOperand.IS_TODAY,
    ].includes(newOperand);

    let recordFilterToUpsert: RecordFilter | null | undefined = null;

    if (objectFilterDropdownFilterHasBeenCreated) {
      recordFilterToUpsert = {
        ...objectFilterDropdownCurrentRecordFilter,
        operand: newOperand,
      } satisfies RecordFilter;
    } else if (isValuelessOperand) {
      if (!isDefined(fieldMetadataItemUsedInDropdown)) {
        throw new Error(
          doNotTranslate(
            'FieldMetadataItemUsedInDropdown is not defined, cannot create empty record filter, this should not happen',
          ),
        );
      }

      const { newRecordFilter: emptyRecordFilter } =
        createEmptyRecordFilterFromFieldMetadataItem(
          fieldMetadataItemUsedInDropdown,
        );

      recordFilterToUpsert = {
        ...emptyRecordFilter,
        operand: newOperand,
      } satisfies RecordFilter;
    }

    if (
      isDefined(recordFilterToUpsert) &&
      (recordFilterToUpsert.type === 'DATE' ||
        recordFilterToUpsert.type === 'DATE_TIME')
    ) {
      const previousDateRange = dateRangeFilterValueSchema.safeParse(
        recordFilterToUpsert.value,
      );

      if (newOperand === RecordFilterOperand.IS_RELATIVE) {
        const newRelativeDateFilter = getRelativeDateFilterWithUserTimezone(
          DEFAULT_RELATIVE_DATE_FILTER_VALUE,
        );

        recordFilterToUpsert.value = stringifyRelativeDateFilter(
          newRelativeDateFilter,
        );
      } else if (newOperand === RecordFilterOperand.IS_BETWEEN) {
        recordFilterToUpsert.value = stringifyDateRangeFilterValue(
          getDateRangeFilterValueFromDateFilterValue({
            value: recordFilterToUpsert.value,
            timeZone: userTimezone,
          }),
        );
      } else if (previousDateRange.success) {
        const startDay = previousDateRange.data.start.toString();

        recordFilterToUpsert.value =
          recordFilterToUpsert.type === 'DATE' ||
          newOperand === RecordFilterOperand.IS
            ? startDay
            : convertDateTimeFilterValue(startDay, newOperand, userTimezone);
      } else {
        const filterValueIsEmpty = !isNonEmptyString(
          recordFilterToUpsert.value,
        );

        const isStillRelativeFilterValue =
          relativeDateFilterStringifiedSchema.safeParse(
            recordFilterToUpsert.value,
          );

        const previousOperand =
          objectFilterDropdownCurrentRecordFilter?.operand;

        const isDateTimeOperandFormatChange =
          recordFilterToUpsert.type === 'DATE_TIME' &&
          !filterValueIsEmpty &&
          !isStillRelativeFilterValue.success &&
          (previousOperand === RecordFilterOperand.IS ||
            newOperand === RecordFilterOperand.IS);

        if (isDateTimeOperandFormatChange) {
          recordFilterToUpsert.value = convertDateTimeFilterValue(
            recordFilterToUpsert.value,
            newOperand,
            userTimezone,
          );
        } else if (filterValueIsEmpty || isStillRelativeFilterValue.success) {
          const zonedDateToUse = Temporal.Now.zonedDateTimeISO(userTimezone);

          if (recordFilterToUpsert.type === 'DATE') {
            const initialNowDateFilterValue = zonedDateToUse
              .toPlainDate()
              .toString();

            recordFilterToUpsert.value = initialNowDateFilterValue;
          } else {
            if (newOperand === RecordFilterOperand.IS) {
              recordFilterToUpsert.value = zonedDateToUse
                .toPlainDate()
                .toString();
            } else {
              recordFilterToUpsert.value = zonedDateToUse
                .toInstant()
                .toString();
            }
          }
        }
      }
    }

    if (isDefined(recordFilterToUpsert)) {
      upsertObjectFilterDropdownCurrentFilter(recordFilterToUpsert);
    }

    setSelectedOperandInDropdown(newOperand);
  };

  return {
    applyObjectFilterDropdownOperand,
  };
};

const convertDateTimeFilterValue = (
  currentValue: string,
  targetOperand: RecordFilterOperand,
  userTimezone: string,
): string => {
  const zonedDateToUse = Temporal.Now.zonedDateTimeISO(userTimezone);

  if (targetOperand === RecordFilterOperand.IS) {
    try {
      const existingZoned = currentValue.includes(doNotTranslate('T'))
        ? Temporal.Instant.from(currentValue).toZonedDateTimeISO(userTimezone)
        : Temporal.PlainDate.from(currentValue).toZonedDateTime(userTimezone);

      return existingZoned.toPlainDate().toString();
    } catch {
      return zonedDateToUse.toPlainDate().toString();
    }
  } else {
    try {
      const existingPlainDate = Temporal.PlainDate.from(currentValue);
      const currentTime = zonedDateToUse.toPlainTime();
      const zonedFromPlain = existingPlainDate.toZonedDateTime({
        timeZone: userTimezone,
        plainTime: currentTime,
      });
      return zonedFromPlain.toInstant().toString();
    } catch {
      return zonedDateToUse.toInstant().toString();
    }
  }
};
