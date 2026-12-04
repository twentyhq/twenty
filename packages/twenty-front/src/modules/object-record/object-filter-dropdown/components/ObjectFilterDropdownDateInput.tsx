import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { CalendarStartDay } from 'twenty-shared/constants';

import { detectCalendarStartDay } from '@/localization/utils/detection/detectCalendarStartDay';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { getRelativeDateDisplayValue } from '@/object-record/object-filter-dropdown/utils/getRelativeDateDisplayValue';
import { DatePicker } from '@/ui/input/components/internal/date/components/DatePicker';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { UserContext } from '@/users/contexts/UserContext';
import { stringifyRelativeDateFilter } from '@/views/view-filter-value/utils/stringifyRelativeDateFilter';
import { useContext } from 'react';
import { type FirstDayOfTheWeek, ViewFilterOperand } from 'twenty-shared/types';
import {
  isDefined,
  type RelativeDateFilter,
  resolveDateFilter,
} from 'twenty-shared/utils';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { formatDateString } from '@/object-record/record-field/ui/utils/formatDateString';

type ObjectFilterDropdownDateInputContentProps = {
  instanceId: string;
  filter?: Pick<RecordFilter, 'value' | 'operand'> | null;
  onChange: (value: string, displayValue: string) => void;
  operand: ViewFilterOperand | null | undefined;
};

export const ObjectFilterDropdownDateInputContent = ({
  instanceId,
  filter,
  onChange,
  operand,
}: ObjectFilterDropdownDateInputContentProps) => {
  const { dateFormat, timeZone } = useContext(UserContext);
  const dateLocale = useAtomStateValue(dateLocaleState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const handleAbsoluteDateChange = (newPlainDate: string | null) => {
    if (!isDefined(newPlainDate)) {
      onChange('', '');
      return;
    }

    const newFilterValue = newPlainDate;

    // TODO: remove this and use getDisplayValue instead
    const formattedDate = formatDateString({
      value: newPlainDate,
      timeZone,
      dateFormat,
      localeCatalog: dateLocale.localeCatalog,
    });

    const newDisplayValue = isDefined(newPlainDate) ? formattedDate : '';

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

  const isRelativeOperand = operand === ViewFilterOperand.IS_RELATIVE;

  const handleClear = () => {
    isRelativeOperand
      ? handleRelativeDateChange(null)
      : handleAbsoluteDateChange(null);
  };

  const resolvedValue = filter ? resolveDateFilter(filter) : null;

  const relativeDate =
    isDefined(resolvedValue) && typeof resolvedValue === 'object'
      ? resolvedValue
      : undefined;

  const safePlainDateValue: string | undefined =
    isDefined(resolvedValue) && typeof resolvedValue === 'string'
      ? resolvedValue
      : undefined;

  return (
    <DatePicker
      instanceId={instanceId}
      relativeDate={relativeDate}
      isRelative={isRelativeOperand}
      plainDateString={safePlainDateValue ?? null}
      onChange={handleAbsoluteDateChange}
      onRelativeDateChange={handleRelativeDateChange}
      onClear={handleClear}
    />
  );
};

export const ObjectFilterDropdownDateInput = () => {
  const objectFilterDropdownCurrentRecordFilter = useAtomComponentStateValue(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();
  const selectedOperandInDropdown = useAtomComponentStateValue(
    selectedOperandInDropdownComponentState,
  );

  return (
    <ObjectFilterDropdownDateInputContent
      instanceId="object-filter-dropdown-date-input"
      filter={objectFilterDropdownCurrentRecordFilter}
      onChange={applyObjectFilterDropdownFilterValue}
      operand={selectedOperandInDropdown}
    />
  );
};
