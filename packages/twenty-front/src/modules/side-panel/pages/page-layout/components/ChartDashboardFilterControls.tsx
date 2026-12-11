import { AdvancedFilterSidePanelRecordFilterOperandSelect } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterOperandSelect';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { ChartDashboardFilterPickerRow } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPickerRow';
import { ChartDashboardFilterValueInput } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterValueInput';
import { RecordFilterOperand } from 'twenty-shared/types';

// Operands whose value input can hold the dashboard filter picker itself.
const VALUE_INPUT_PICKER_OPERANDS = [
  RecordFilterOperand.IS,
  RecordFilterOperand.IS_NOT,
  RecordFilterOperand.IS_BEFORE,
  RecordFilterOperand.IS_AFTER,
  RecordFilterOperand.CONTAINS,
  RecordFilterOperand.DOES_NOT_CONTAIN,
];

type ChartDashboardFilterControlsProps = Pick<
  RecordFilter,
  'fieldMetadataId' | 'operand'
> & {
  recordFilterId: string;
};

export const ChartDashboardFilterControls = ({
  recordFilterId,
  fieldMetadataId,
  operand,
}: ChartDashboardFilterControlsProps) => {
  if (VALUE_INPUT_PICKER_OPERANDS.includes(operand)) {
    return (
      <>
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
        <ChartDashboardFilterValueInput
          recordFilterId={recordFilterId}
          fieldMetadataId={fieldMetadataId}
        />
      </>
    );
  }

  if (!configurableViewFilterOperands.has(operand)) {
    return (
      <ChartDashboardFilterPickerRow
        recordFilterId={recordFilterId}
        fieldMetadataId={fieldMetadataId}
      >
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
      </ChartDashboardFilterPickerRow>
    );
  }

  return (
    <>
      <AdvancedFilterSidePanelRecordFilterOperandSelect
        recordFilterId={recordFilterId}
      />
      <ChartDashboardFilterPickerRow
        recordFilterId={recordFilterId}
        fieldMetadataId={fieldMetadataId}
        hasLabelAboveControl={operand === RecordFilterOperand.IS_BETWEEN}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </ChartDashboardFilterPickerRow>
    </>
  );
};
