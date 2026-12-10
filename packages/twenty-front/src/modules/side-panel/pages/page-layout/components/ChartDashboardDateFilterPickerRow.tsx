import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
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

type ChartDashboardDateFilterPickerRowProps = {
  recordFilterId: string;
  fieldMetadataId: string;
  hasLabelAboveControl?: boolean;
  children: ReactNode;
};

export const ChartDashboardDateFilterPickerRow = ({
  recordFilterId,
  fieldMetadataId,
  hasLabelAboveControl,
  children,
}: ChartDashboardDateFilterPickerRowProps) => {
  return (
    <StyledRow hasLabelAboveControl={hasLabelAboveControl}>
      <StyledControl>{children}</StyledControl>
      <ChartDashboardDateFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        isAttachedToInput={false}
        recordFilterId={recordFilterId}
      />
    </StyledRow>
  );
};
