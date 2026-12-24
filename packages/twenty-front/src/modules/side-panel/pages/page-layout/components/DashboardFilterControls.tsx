import { AdvancedFilterSidePanelRecordFilterOperandSelect } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterOperandSelect';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { DashboardFilterPickerRow } from '@/side-panel/pages/page-layout/components/DashboardFilterPickerRow';
import { DashboardFilterValueInput } from '@/side-panel/pages/page-layout/components/DashboardFilterValueInput';
import { RecordFilterOperand } from 'twenty-shared/types';

const VALUE_INPUT_PICKER_OPERANDS = [
  RecordFilterOperand.IS,
  RecordFilterOperand.IS_NOT,
  RecordFilterOperand.IS_BEFORE,
  RecordFilterOperand.IS_AFTER,
  RecordFilterOperand.CONTAINS,
  RecordFilterOperand.DOES_NOT_CONTAIN,
  RecordFilterOperand.GREATER_THAN_OR_EQUAL,
  RecordFilterOperand.LESS_THAN_OR_EQUAL,
];

type DashboardFilterControlsProps = Pick<RecordFilter, 'operand'> & {
  recordFilterId: string;
  bindingField: DashboardFilterBindingField;
};

export const DashboardFilterControls = ({
  recordFilterId,
  bindingField,
  operand,
}: DashboardFilterControlsProps) => {
  if (VALUE_INPUT_PICKER_OPERANDS.includes(operand)) {
    return (
      <>
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
        <DashboardFilterValueInput
          recordFilterId={recordFilterId}
          bindingField={bindingField}
        />
      </>
    );
  }

  if (!configurableViewFilterOperands.has(operand)) {
    return (
      <DashboardFilterPickerRow
        recordFilterId={recordFilterId}
        bindingField={bindingField}
      >
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
      </DashboardFilterPickerRow>
    );
  }

  return (
    <>
      <AdvancedFilterSidePanelRecordFilterOperandSelect
        recordFilterId={recordFilterId}
      />
      <DashboardFilterPickerRow
        recordFilterId={recordFilterId}
        bindingField={bindingField}
        hasLabelAboveControl={operand === RecordFilterOperand.IS_BETWEEN}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </DashboardFilterPickerRow>
    </>
  );
};
