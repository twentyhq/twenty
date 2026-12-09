import {
  AdvancedFilterContext,
  type RootFilterOperandAndValueContainerComponent,
} from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { useRemoveRecordFilter } from '@/object-record/record-filter/hooks/useRemoveRecordFilter';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { styled } from '@linaria/react';
import { createContext, type ReactNode, useContext } from 'react';
import { RecordFilterOperand } from 'twenty-shared/types';
import { isDefined, isFieldMetadataDateKind } from 'twenty-shared/utils';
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

const ChartDashboardDateFilterPickerContext = createContext<ReactNode>(null);

const ChartDashboardDateFilterVariablePicker: VariablePickerComponent = () =>
  useContext(ChartDashboardDateFilterPickerContext);

export const ChartDashboardDateFilterOperandAndValueContainer: RootFilterOperandAndValueContainerComponent =
  ({ recordFilter, operandSelect, valueInput }) => {
    const advancedFilterContext = useContext(AdvancedFilterContext);
    const { removeRecordFilter } = useRemoveRecordFilter();
    const field = advancedFilterContext.objectMetadataItem.fields.find(
      ({ id }) => id === recordFilter.fieldMetadataId,
    );

    if (
      !isDefined(field) ||
      !field.isActive ||
      !isFieldMetadataDateKind(field.type) ||
      isDefined(recordFilter.relationTargetFieldMetadataId) ||
      isDefined(recordFilter.subFieldName)
    ) {
      return (
        <>
          {operandSelect}
          {valueInput}
        </>
      );
    }

    const hasSingleDateInput = SINGLE_VALUE_DATE_OPERANDS.includes(
      recordFilter.operand,
    );
    const picker = (
      <ChartDashboardDateFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilter.id}`}
        fieldMetadataId={field.id}
        isAttachedToInput={hasSingleDateInput}
        onConnected={() =>
          removeRecordFilter({ recordFilterId: recordFilter.id })
        }
      />
    );

    if (hasSingleDateInput) {
      return (
        <>
          {operandSelect}
          <AdvancedFilterContext.Provider
            value={{
              ...advancedFilterContext,
              VariablePicker: ChartDashboardDateFilterVariablePicker,
            }}
          >
            <ChartDashboardDateFilterPickerContext.Provider value={picker}>
              {valueInput}
            </ChartDashboardDateFilterPickerContext.Provider>
          </AdvancedFilterContext.Provider>
        </>
      );
    }

    if (!configurableViewFilterOperands.has(recordFilter.operand)) {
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
          hasLabelAboveControl={
            recordFilter.operand === RecordFilterOperand.IS_BETWEEN
          }
        >
          <StyledControl>{valueInput}</StyledControl>
          {picker}
        </StyledRow>
      </>
    );
  };
