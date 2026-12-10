import { AdvancedFilterSidePanelRecordFilterOperandSelect } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterOperandSelect';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { ChartDashboardDateFilterPickerRow } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPickerRow';
import { ChartDashboardDateFilterSingleDateInput } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterSingleDateInput';
import { RecordFilterOperand } from 'twenty-shared/types';

const SINGLE_VALUE_DATE_OPERANDS = [
  RecordFilterOperand.IS,
  RecordFilterOperand.IS_BEFORE,
  RecordFilterOperand.IS_AFTER,
];

type ChartDashboardDateFilterControlsProps = Pick<
  RecordFilter,
  'fieldMetadataId' | 'operand'
> & {
  recordFilterId: string;
};

export const ChartDashboardDateFilterControls = ({
  recordFilterId,
  fieldMetadataId,
  operand,
}: ChartDashboardDateFilterControlsProps) => {
  if (SINGLE_VALUE_DATE_OPERANDS.includes(operand)) {
    return (
      <>
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
        <ChartDashboardDateFilterSingleDateInput
          recordFilterId={recordFilterId}
          fieldMetadataId={fieldMetadataId}
        />
      </>
    );
  }

  if (!configurableViewFilterOperands.has(operand)) {
    return (
      <ChartDashboardDateFilterPickerRow
        recordFilterId={recordFilterId}
        fieldMetadataId={fieldMetadataId}
      >
        <AdvancedFilterSidePanelRecordFilterOperandSelect
          recordFilterId={recordFilterId}
        />
      </ChartDashboardDateFilterPickerRow>
    );
  }

  return (
    <>
      <AdvancedFilterSidePanelRecordFilterOperandSelect
        recordFilterId={recordFilterId}
      />
      <ChartDashboardDateFilterPickerRow
        recordFilterId={recordFilterId}
        fieldMetadataId={fieldMetadataId}
        hasLabelAboveControl={operand === RecordFilterOperand.IS_BETWEEN}
      >
        <AdvancedFilterSidePanelValueFormInput
          recordFilterId={recordFilterId}
        />
      </ChartDashboardDateFilterPickerRow>
    </>
  );
};
