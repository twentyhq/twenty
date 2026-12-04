import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { DatePicker } from '@/ui/input/components/internal/date/components/DatePicker';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { DateRangePicker } from '@/ui/input/components/internal/date/components/DateRangePicker';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownMenuHeader } from '@/ui/layout/dropdown/components/DropdownMenuHeader/DropdownMenuHeader';
import { DropdownMenuHeaderLeftComponent } from '@/ui/layout/dropdown/components/DropdownMenuHeader/internal/DropdownMenuHeaderLeftComponent';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { LegacyDropdownContent } from '@/ui/layout/dropdown/components/LegacyDropdownContent';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import {
  instantFilterValueSchema,
  isDefined,
  isRecordFilterOperandExpectingValue,
  plainDateFilterValueSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { IconX } from 'twenty-ui/icon';
import { LightButton } from 'twenty-ui/components/input';
import {
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const DATE_OPERANDS: ViewFilterOperand[] = getRecordFilterOperands({
  filterType: 'DATE',
})
  .filter((operand) => operand !== ViewFilterOperand.IS_RELATIVE)
  .map((operand) => ViewFilterOperand[operand]);

type DashboardDateFilterDropdownProps = {
  dropdownId: string;
  label: string;
  supportsDateTime: boolean;
  value: PageLayoutFilterDefaultValue | null;
  onChange: (value: PageLayoutFilterDefaultValue | null) => void;
};

export const DashboardDateFilterDropdown = ({
  dropdownId,
  label,
  supportsDateTime,
  value,
  onChange,
}: DashboardDateFilterDropdownProps) => {
  const { t } = useLingui();
  const { closeDropdown } = useCloseDropdown();
  const { userTimezone } = useUserTimezone();
  const [selectedOperand, setSelectedOperand] = useState(
    isDefined(value) && DATE_OPERANDS.includes(value.operand)
      ? value.operand
      : ViewFilterOperand.IS,
  );

  const options = DATE_OPERANDS.map((operand) => ({
    label: getOperandLabel(operand),
    value: operand,
  }));
  const expectsValue = isRecordFilterOperandExpectingValue(selectedOperand);
  const selectedInstant = instantFilterValueSchema.safeParse(value?.value).data;
  const selectedDateTime = selectedInstant?.toZonedDateTimeISO(userTimezone);
  const selectedDate =
    selectedDateTime?.toPlainDate() ??
    plainDateFilterValueSchema.safeParse(value?.value).data;
  const usesTime =
    (supportsDateTime || isDefined(selectedInstant)) &&
    (selectedOperand === ViewFilterOperand.IS_AFTER ||
      selectedOperand === ViewFilterOperand.IS_BEFORE);

  const handleOperandChange = (operand: ViewFilterOperand) => {
    setSelectedOperand(operand);

    if (!isRecordFilterOperandExpectingValue(operand)) {
      onChange({ operand, value: '' });
    } else if (
      operand !== ViewFilterOperand.IS_BETWEEN &&
      isDefined(selectedDate)
    ) {
      const keepsTime =
        operand === ViewFilterOperand.IS_AFTER ||
        operand === ViewFilterOperand.IS_BEFORE;
      onChange({
        operand,
        value:
          keepsTime && isDefined(selectedInstant)
            ? selectedInstant.toString()
            : selectedDate.toString(),
      });
    }
  };

  const handleDateChange = (date: string | null) => {
    onChange(
      isDefined(date) ? { operand: selectedOperand, value: date } : null,
    );
  };

  return (
    <LegacyDropdownContent widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}>
      <DropdownMenuHeader
        StartComponent={
          <DropdownMenuHeaderLeftComponent
            onClick={() => closeDropdown(dropdownId)}
            Icon={IconX}
          />
        }
      >
        {label}
      </DropdownMenuHeader>
      <DropdownMenuInnerSelect
        dropdownId={`${dropdownId}-operand`}
        aria-label={t`Operand`}
        selectedOption={{
          label: getOperandLabel(selectedOperand),
          value: selectedOperand,
        }}
        options={options}
        onChange={(option) => {
          const operand = DATE_OPERANDS.find((value) => value === option.value);

          if (isDefined(operand)) {
            handleOperandChange(operand);
          }
        }}
        widthInPixels={DATE_PICKER_DROPDOWN_CONTENT_WIDTH}
      />
      {expectsValue && (
        <>
          <DropdownMenuSeparator />
          {selectedOperand === ViewFilterOperand.IS_BETWEEN ? (
            <DateRangePicker
              instanceId={dropdownId}
              dateRange={getDateRangeFilterValueFromDateFilterValue({
                value: value?.value,
                timeZone: userTimezone,
              })}
              onChange={(dateRange) => {
                onChange({
                  operand: selectedOperand,
                  value: stringifyDateRangeFilterValue(dateRange),
                });
              }}
            />
          ) : usesTime ? (
            <DateTimePicker
              instanceId={dropdownId}
              date={
                selectedDateTime ??
                selectedDate?.toZonedDateTime(userTimezone) ??
                null
              }
              onChange={(date) =>
                handleDateChange(date?.toInstant().toString() ?? null)
              }
              clearable={false}
            />
          ) : (
            <DatePicker
              instanceId={dropdownId}
              plainDateString={selectedDate?.toString() ?? null}
              onChange={handleDateChange}
              clearable={false}
            />
          )}
        </>
      )}
      {isDefined(value) && (
        <LightButton
          emphasis="subtle"
          onClick={() => {
            onChange(null);
            closeDropdown(dropdownId);
          }}
        >
          {t`Clear`}
        </LightButton>
      )}
    </LegacyDropdownContent>
  );
};
