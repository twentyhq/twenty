import { ObjectFilterDropdownDateInputContent } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateInput';
import { ObjectFilterDropdownDateRangeInputContent } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateRangeInput';
import { ObjectFilterDropdownDateTimeInputContent } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownDateTimeInput';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { type ReactNode } from 'react';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isRecordFilterOperandExpectingValue } from 'twenty-shared/utils';

type ObjectFilterDropdownDateFilterInputProps = {
  dropdownId: string;
  filterType: 'DATE' | 'DATE_TIME';
  operand: ViewFilterOperand | null | undefined;
  operandSelect: ReactNode;
  filter?: Pick<RecordFilter, 'operand' | 'value'> | null;
  onChange: (value: string, displayValue: string) => void;
};

export const ObjectFilterDropdownDateFilterInput = ({
  dropdownId,
  filterType,
  operand,
  operandSelect,
  filter,
  onChange,
}: ObjectFilterDropdownDateFilterInputProps) => {
  if (!operand || !isRecordFilterOperandExpectingValue(operand)) {
    return <>{operandSelect}</>;
  }

  return (
    <>
      {operandSelect}
      <DropdownMenuSeparator />
      {operand === ViewFilterOperand.IS_BETWEEN ? (
        <ObjectFilterDropdownDateRangeInputContent
          instanceId={`${dropdownId}-date-range`}
          filter={filter}
          onChange={onChange}
        />
      ) : filterType === 'DATE_TIME' && operand !== ViewFilterOperand.IS ? (
        <ObjectFilterDropdownDateTimeInputContent
          instanceId={`${dropdownId}-date-time`}
          filter={filter}
          onChange={onChange}
        />
      ) : (
        <ObjectFilterDropdownDateInputContent
          instanceId={`${dropdownId}-date`}
          filter={filter}
          operand={operand}
          onChange={onChange}
        />
      )}
    </>
  );
};
