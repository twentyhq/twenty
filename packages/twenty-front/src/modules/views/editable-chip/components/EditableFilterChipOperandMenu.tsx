import { type RecordFilterOperand } from 'twenty-shared/types';

import { useApplyObjectFilterDropdownOperand } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownOperand';
import { RecordFilterChipOperandMenu } from '@/object-record/record-filter/components/RecordFilterChipOperandMenu';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';

type EditableFilterChipOperandMenuProps = {
  recordFilter: RecordFilter;
  onOperandSelect: (operand: RecordFilterOperand) => void;
};

export const EditableFilterChipOperandMenu = ({
  recordFilter,
  onOperandSelect,
}: EditableFilterChipOperandMenuProps) => {
  const { applyObjectFilterDropdownOperand } =
    useApplyObjectFilterDropdownOperand();

  const handleOperandSelect = (operand: RecordFilterOperand) => {
    if (operand !== recordFilter.operand) {
      applyObjectFilterDropdownOperand(operand);
    }

    onOperandSelect(operand);
  };

  return (
    <RecordFilterChipOperandMenu
      operands={getRecordFilterOperands({
        filterType: recordFilter.type,
        subFieldName: recordFilter.subFieldName,
      })}
      selectedOperand={recordFilter.operand}
      onOperandSelect={handleOperandSelect}
    />
  );
};
