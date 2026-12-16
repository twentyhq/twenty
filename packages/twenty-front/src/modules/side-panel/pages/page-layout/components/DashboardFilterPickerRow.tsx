import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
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
  bindingField: DashboardFilterBindingField;
  hasLabelAboveControl?: boolean;
  children: ReactNode;
};

export const DashboardFilterPickerRow = ({
  recordFilterId,
  bindingField,
  hasLabelAboveControl,
  children,
}: DashboardFilterPickerRowProps) => {
  return (
    <StyledRow hasLabelAboveControl={hasLabelAboveControl}>
      <StyledControl>{children}</StyledControl>
      <DashboardFilterPicker
        dropdownId={`dashboard-filter-rule-${recordFilterId}`}
        bindingField={bindingField}
        isAttachedToInput={false}
        recordFilterId={recordFilterId}
      />
    </StyledRow>
  );
};
