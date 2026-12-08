import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { isRecordFilterConnectableToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardDateFilter';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: start;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  padding-right: ${themeCssVariables.spacing[8]};
  position: relative;
`;

const StyledValueInput = styled.div`
  flex: 1;
  min-width: 0;
`;

type ChartDashboardDateFilterValueInputContainerProps = {
  recordFilterId: string;
  children?: ReactNode;
};

export const ChartDashboardDateFilterValueInputContainer = ({
  recordFilterId,
  children,
}: ChartDashboardDateFilterValueInputContainerProps) => {
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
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
      fieldMetadataItems: objectMetadataItem.fields,
    })
  ) {
    return children;
  }

  return (
    <StyledContainer>
      <StyledValueInput>{children}</StyledValueInput>
      <ChartDashboardDateFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
        fieldMetadataId={recordFilter.fieldMetadataId}
        recordFilterId={recordFilterId}
      />
    </StyledContainer>
  );
};
