import { AdvancedFilterSidePanelValueFormInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormInput';
import {
  AdvancedFilterContext,
  type FilterOperandAndValueContainerComponent,
} from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import {
  RecordFilterGroupLogicalOperator,
  RecordFilterOperand,
} from 'twenty-shared/types';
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

export const ChartDashboardDateFilterOperandAndValueContainer: FilterOperandAndValueContainerComponent =
  ({ recordFilter, recordFilterGroup, operandSelect, valueInput }) => {
    const { objectMetadataItem, readonly } = useContext(AdvancedFilterContext);
    const isInRootAndGroup =
      !isDefined(recordFilterGroup.parentRecordFilterGroupId) &&
      recordFilterGroup.logicalOperator ===
        RecordFilterGroupLogicalOperator.AND;
    const field = objectMetadataItem.fields.find(
      ({ id }) => id === recordFilter.fieldMetadataId,
    );

    if (
      readonly ||
      !isInRootAndGroup ||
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
        recordFilterId={recordFilter.id}
      />
    );

    if (hasSingleDateInput) {
      return (
        <>
          {operandSelect}
          <AdvancedFilterSidePanelValueFormInput
            recordFilterId={recordFilter.id}
            dateInputRightElement={picker}
          />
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
