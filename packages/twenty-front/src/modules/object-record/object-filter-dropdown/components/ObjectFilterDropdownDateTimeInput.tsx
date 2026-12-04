import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { CalendarStartDay } from 'twenty-shared/constants';

import { detectCalendarStartDay } from '@/localization/utils/detection/detectCalendarStartDay';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { getRelativeDateDisplayValue } from '@/object-record/object-filter-dropdown/utils/getRelativeDateDisplayValue';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { stringifyRelativeDateFilter } from '@/views/view-filter-value/utils/stringifyRelativeDateFilter';
import { useContext } from 'react';
import { ViewFilterOperand, type FirstDayOfTheWeek } from 'twenty-shared/types';
import {
  isDefined,
  resolveDateTimeFilter,
  type RelativeDateFilter,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { isNonEmptyString } from '@sniptt/guards';
import { Temporal } from 'temporal-polyfill';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { formatDateTimeString } from '@/object-record/record-field/ui/utils/formatDateTimeString';

type ObjectFilterDropdownDateTimeInputContentProps = {
  instanceId: string;
  filter?: Pick<RecordFilter, 'value' | 'operand'> | null;
  onChange: (value: string, displayValue: string) => void;
};

export const ObjectFilterDropdownDateTimeInputContent = ({
  instanceId,
  filter,
  onChange,
}: ObjectFilterDropdownDateTimeInputContentProps) => {
  const { dateFormat, timeFormat, timeZone } = useContext(UserContext);
  const dateLocale = useAtomStateValue(dateLocaleState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { userTimezone } = useUserTimezone();

  const handleAbsoluteDateChange = (newDate: Temporal.ZonedDateTime | null) => {
    const newFilterValue = newDate?.toInstant().toString() ?? '';

    const formattedDateTime = formatDateTimeString({
      value: newFilterValue,
      timeZone,
      dateFormat,
      timeFormat,
      localeCatalog: dateLocale.localeCatalog,
    });

    const newDisplayValue = isDefined(newDate) ? formattedDateTime : '';

    onChange(newFilterValue, newDisplayValue);
  };

  const handleRelativeDateChange = (
    relativeDate: RelativeDateFilter | null,
  ) => {
    const userDefinedCalendarStartDay =
      CalendarStartDay[
        currentWorkspaceMember?.calendarStartDay ?? CalendarStartDay.SYSTEM
      ];
    const defaultSystemCalendarStartDay = detectCalendarStartDay();

    const resolvedCalendarStartDay = (
      userDefinedCalendarStartDay === CalendarStartDay[CalendarStartDay.SYSTEM]
        ? defaultSystemCalendarStartDay
        : userDefinedCalendarStartDay
    ) as FirstDayOfTheWeek;

    const newFilterValue = relativeDate
      ? stringifyRelativeDateFilter({
          ...relativeDate,
          timezone: timeZone,
          firstDayOfTheWeek: resolvedCalendarStartDay,
        })
      : '';

    const newDisplayValue = relativeDate
      ? getRelativeDateDisplayValue(relativeDate)
      : '';

    onChange(newFilterValue, newDisplayValue);
  };

  const resolvedValue = filter ? resolveDateTimeFilter(filter) : null;

  const isRelativeDateFilter =
    filter?.operand === ViewFilterOperand.IS_RELATIVE &&
    isDefined(resolvedValue) &&
    typeof resolvedValue === 'object';

  const relativeDate = isRelativeDateFilter ? resolvedValue : undefined;
  const stringFilterValue =
    filter?.operand !== ViewFilterOperand.IS_RELATIVE &&
    typeof resolvedValue === 'string'
      ? resolvedValue
      : undefined;

  const internalZonedDateTime =
    !isRelativeDateFilter && isNonEmptyString(stringFilterValue)
      ? // Date and time syntax must stay stable across locales.
        stringFilterValue.includes(doNotTranslate('T'))
        ? Temporal.Instant.from(stringFilterValue).toZonedDateTimeISO(
            timeZone ?? userTimezone,
          )
        : Temporal.PlainDate.from(stringFilterValue).toZonedDateTime(
            timeZone ?? userTimezone,
          )
      : null;

  return (
    <DateTimePicker
      instanceId={instanceId}
      relativeDate={relativeDate}
      isRelative={isRelativeDateFilter}
      date={internalZonedDateTime}
      onChange={handleAbsoluteDateChange}
      onRelativeDateChange={handleRelativeDateChange}
      clearable={false}
    />
  );
};

export const ObjectFilterDropdownDateTimeInput = () => {
  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  return (
    <ObjectFilterDropdownDateTimeInputContent
      instanceId="object-filter-dropdown-date-time-input"
      filter={objectFilterDropdownCurrentRecordFilter}
      onChange={applyObjectFilterDropdownFilterValue}
    />
  );
};
