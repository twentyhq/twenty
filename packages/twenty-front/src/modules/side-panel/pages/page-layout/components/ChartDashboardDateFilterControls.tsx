import { AdvancedFilterSidePanelRecordFilterOperandSelect } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterOperandSelect';
import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { ChartDashboardDateFilterVariablePicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterVariablePicker';
import { ChartDashboardDateFilterVariablePickerContext } from '@/side-panel/pages/page-layout/contexts/ChartDashboardDateFilterVariablePickerContext';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledRow = styled.div<{ hasLabelAboveControl?: boolean }>`
  align-items: ${({ hasLabelAboveControl }) =>
    hasLabelAboveControl ? 'flex-end' : 'flex-start'};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledControl = styled.div`
  flex: 1;
  min-width: 0;
`;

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
  const advancedFilterContext = useContext(AdvancedFilterContext);
  const operandSelect = (
    <AdvancedFilterSidePanelRecordFilterOperandSelect
      recordFilterId={recordFilterId}
    />
  );

  if (SINGLE_VALUE_DATE_OPERANDS.includes(operand)) {
    return (
      <>
        {operandSelect}
        <AdvancedFilterContext.Provider
          value={{
            ...advancedFilterContext,
            VariablePicker: ChartDashboardDateFilterVariablePicker,
          }}
        >
          <ChartDashboardDateFilterVariablePickerContext.Provider
            value={{ recordFilterId, fieldMetadataId }}
          >
            <AdvancedFilterSidePanelValueFormInput
              recordFilterId={recordFilterId}
            />
          </ChartDashboardDateFilterVariablePickerContext.Provider>
        </AdvancedFilterContext.Provider>
      </>
    );
  }

  const picker = (
    <ChartDashboardDateFilterPicker
      dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
      fieldMetadataId={fieldMetadataId}
      isAttachedToInput={false}
      recordFilterId={recordFilterId}
    />
  );

  if (!configurableViewFilterOperands.has(operand)) {
    return (
      <StyledRow>
        <StyledControl>{operandSelect}</StyledControl>
        {picker}
      </StyledRow>
    );
  }

  return (
    <>
      {operandSelect}
      <StyledRow
        hasLabelAboveControl={operand === RecordFilterOperand.IS_BETWEEN}
      >
        <StyledControl>
          <AdvancedFilterSidePanelValueFormInput
            recordFilterId={recordFilterId}
          />
        </StyledControl>
        {picker}
      </StyledRow>
    </>
  );
};
