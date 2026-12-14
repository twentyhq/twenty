import { EDITABLE_DASHBOARD_FILTER_TYPES } from '@/page-layout/dashboard-filters/constants/EditableDashboardFilterTypes';
import { DashboardFilterChip } from '@/page-layout/dashboard-filters/components/DashboardFilterChip';
import { DashboardFiltersResetButton } from '@/page-layout/dashboard-filters/components/DashboardFiltersResetButton';
import { useDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardFilters';
import { getDashboardFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardFiltersBoundToWidgets';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledChips = styled.div`
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

type DashboardFiltersBarProps = {
  activeTabId: string;
};

export const DashboardFiltersBar = ({
  activeTabId,
}: DashboardFiltersBarProps) => {
  const { t } = useLingui();
  const filters = useDashboardFilters();
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);

  const boundFilters = getDashboardFiltersBoundToWidgets({
    filters,
    widgets: activeTab.widgets,
  }).filter(({ type }) => EDITABLE_DASHBOARD_FILTER_TYPES.includes(type));

  if (!isNonEmptyArray(boundFilters)) {
    return null;
  }

  return (
    <StyledBar aria-label={t`Dashboard filters`} role="group">
      <StyledChips>
        {boundFilters.map((filter) => (
          <DashboardFilterChip key={filter.id} filter={filter} />
        ))}
      </StyledChips>
      <DashboardFiltersResetButton
        filterIds={boundFilters.map(({ id }) => id)}
      />
    </StyledBar>
  );
};
