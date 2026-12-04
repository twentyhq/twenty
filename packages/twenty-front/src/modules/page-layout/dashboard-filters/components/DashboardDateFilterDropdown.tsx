import { ObjectFilterDropdownCloseHeader } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownCloseHeader';
import { ObjectFilterDropdownContent } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownContentWrapper';
import { ObjectFilterDropdownDateFilterInput } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateFilterInput';
import { ObjectFilterDropdownOperandSelect } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownOperandSelect';
import { getDateRangeFilterValueFromDateFilterValue } from '@/object-record/object-filter-dropdown/utils/getDateRangeFilterValueFromDateFilterValue';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { type RecordFilterOperand } from 'twenty-shared/types';
import {
  dateRangeFilterValueSchema,
  instantFilterValueSchema,
  isDefined,
  isRecordFilterOperandExpectingValue,
  plainDateFilterValueSchema,
  stringifyDateRangeFilterValue,
} from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconCalendarX } from 'twenty-ui/icon';
import {
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

const DATE_OPERANDS = getRecordFilterOperands({ filterType: 'DATE' }).filter(
  (operand) => operand !== ViewFilterOperand.IS_RELATIVE,
);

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
  const [selectedOperand, setSelectedOperand] = useState<RecordFilterOperand>(
    value?.operand ?? ViewFilterOperand.IS,
  );
  const selectedInstant = instantFilterValueSchema.safeParse(value?.value).data;
  const usesTime =
    (supportsDateTime || isDefined(selectedInstant)) &&
    (selectedOperand === ViewFilterOperand.IS_AFTER ||
      selectedOperand === ViewFilterOperand.IS_BEFORE);
  const hasCalendarClear =
    !usesTime &&
    selectedOperand !== ViewFilterOperand.IS_BETWEEN &&
    isRecordFilterOperandExpectingValue(selectedOperand);

  const handleOperandChange = (operand: RecordFilterOperand) => {
    setSelectedOperand(operand);

    if (!isRecordFilterOperandExpectingValue(operand)) {
      onChange({ operand: ViewFilterOperand[operand], value: '' });
      return;
    }

    if (!isNonEmptyString(value?.value)) {
      return;
    }

    if (operand === ViewFilterOperand.IS_BETWEEN) {
      onChange({
        operand,
        value: stringifyDateRangeFilterValue(
          getDateRangeFilterValueFromDateFilterValue({
            value: value.value,
            timeZone: userTimezone,
          }),
        ),
      });
      return;
    }

    const selectedDate =
      selectedInstant?.toZonedDateTimeISO(userTimezone).toPlainDate() ??
      plainDateFilterValueSchema.safeParse(value.value).data ??
      dateRangeFilterValueSchema.safeParse(value.value).data?.start;

    if (isDefined(selectedDate)) {
      const keepsTime =
        operand === ViewFilterOperand.IS_AFTER ||
        operand === ViewFilterOperand.IS_BEFORE;

      onChange({
        operand: ViewFilterOperand[operand],
        value:
          keepsTime && isDefined(selectedInstant)
            ? selectedInstant.toString()
            : selectedDate.toString(),
      });
    }
  };

  return (
    <ObjectFilterDropdownContent filterType="DATE">
      <ObjectFilterDropdownCloseHeader
        label={label}
        action={
          isDefined(value) && !hasCalendarClear ? (
            <LightIconButton
              aria-label={t`Clear`}
              title={t`Clear`}
              emphasis="subtle"
              size="sm"
              onClick={() => {
                onChange(null);
                closeDropdown();
              }}
            >
              <IconCalendarX />
            </LightIconButton>
          ) : undefined
        }
      />
      <ObjectFilterDropdownDateFilterInput
        dropdownId={dropdownId}
        filterType={usesTime ? 'DATE_TIME' : 'DATE'}
        operand={selectedOperand}
        operandSelect={
          <ObjectFilterDropdownOperandSelect
            dropdownId={`${dropdownId}-inner-select-operand`}
            operand={selectedOperand}
            operands={DATE_OPERANDS}
            isDateFilter
            onChange={handleOperandChange}
          />
        }
        filter={value}
        onChange={(date) =>
          onChange(
            isNonEmptyString(date)
              ? { operand: ViewFilterOperand[selectedOperand], value: date }
              : null,
          )
        }
      />
    </ObjectFilterDropdownContent>
  );
};
