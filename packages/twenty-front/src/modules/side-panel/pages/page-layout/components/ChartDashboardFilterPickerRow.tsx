import { ChartDashboardFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPicker';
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

type ChartDashboardFilterPickerRowProps = {
  recordFilterId: string;
  fieldMetadataId: string;
  hasLabelAboveControl?: boolean;
  children: ReactNode;
};

export const ChartDashboardFilterPickerRow = ({
  recordFilterId,
  fieldMetadataId,
  hasLabelAboveControl,
  children,
}: ChartDashboardFilterPickerRowProps) => {
  return (
    <StyledRow hasLabelAboveControl={hasLabelAboveControl}>
      <StyledControl>{children}</StyledControl>
      <ChartDashboardFilterPicker
        dropdownId={`chart-dashboard-date-filter-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        isAttachedToInput={false}
        recordFilterId={recordFilterId}
      />
    </StyledRow>
  );
};
