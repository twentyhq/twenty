import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { ChartDashboardDateFilterVariablePicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterVariablePicker';
import { CHART_DASHBOARD_DATE_FILTER_SINGLE_VALUE_OPERANDS } from '@/side-panel/pages/page-layout/constants/ChartDashboardDateFilterSingleValueOperands';
import { ChartDashboardDateFilterVariablePickerContext } from '@/side-panel/pages/page-layout/contexts/ChartDashboardDateFilterVariablePickerContext';
import { isRecordFilterConnectableToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardDateFilter';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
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

type ChartDashboardDateFilterOperandAndValueContainerProps = {
  recordFilterId: string;
  operandSelect: ReactNode;
  valueInput: ReactNode;
};

export const ChartDashboardDateFilterOperandAndValueContainer = ({
  recordFilterId,
  operandSelect,
  valueInput,
}: ChartDashboardDateFilterOperandAndValueContainerProps) => {
  const advancedFilterContext = useContext(AdvancedFilterContext);
  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const recordFilter = currentRecordFilters.find(
    ({ id }) => id === recordFilterId,
  );

  if (
    !isDefined(recordFilter) ||
    !isRecordFilterConnectableToDashboardDateFilter({
      recordFilter,
      fieldMetadataItems: advancedFilterContext.objectMetadataItem.fields,
    })
  ) {
    return (
      <>
        {operandSelect}
        {valueInput}
      </>
    );
  }

  if (
    CHART_DASHBOARD_DATE_FILTER_SINGLE_VALUE_OPERANDS.includes(
      recordFilter.operand,
    )
  ) {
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
            value={{
              recordFilterId,
              fieldMetadataId: recordFilter.fieldMetadataId,
            }}
          >
            {valueInput}
          </ChartDashboardDateFilterVariablePickerContext.Provider>
        </AdvancedFilterContext.Provider>
      </>
    );
  }

  const picker = (
    <ChartDashboardDateFilterPicker
      dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
      fieldMetadataId={recordFilter.fieldMetadataId}
      recordFilterId={recordFilterId}
    />
  );

  if (configurableViewFilterOperands.has(recordFilter.operand)) {
    return (
      <>
        {operandSelect}
        <StyledRow
          hasLabelAboveControl={
            recordFilter.operand === RecordFilterOperand.IS_BETWEEN
          }
        >
          <StyledControl>{valueInput}</StyledControl>
          {picker}
        </StyledRow>
      </>
    );
  }

  return (
    <StyledRow>
      <StyledControl>{operandSelect}</StyledControl>
      {picker}
    </StyledRow>
  );
};
