import { DashboardFilterPicker } from '@/side-panel/pages/page-layout/components/DashboardFilterPicker';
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

type DashboardFilterPickerRowProps = {
  recordFilterId: string;
  fieldMetadataId: string;
  hasLabelAboveControl?: boolean;
  children: ReactNode;
};

export const DashboardFilterPickerRow = ({
  recordFilterId,
  fieldMetadataId,
  hasLabelAboveControl,
  children,
}: DashboardFilterPickerRowProps) => {
  return (
    <StyledRow hasLabelAboveControl={hasLabelAboveControl}>
      <StyledControl>{children}</StyledControl>
      <DashboardFilterPicker
        dropdownId={`dashboard-filter-rule-${recordFilterId}`}
        fieldMetadataId={fieldMetadataId}
        isAttachedToInput={false}
        recordFilterId={recordFilterId}
      />
    </StyledRow>
  );
};
