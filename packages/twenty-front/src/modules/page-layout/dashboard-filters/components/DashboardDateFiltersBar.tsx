import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { DashboardDateFiltersResetButton } from '@/page-layout/dashboard-filters/components/DashboardDateFiltersResetButton';
import { useDashboardDateFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardDateFilters';
import { filterDashboardDateFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/filterDashboardDateFiltersBoundToWidgets';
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

type DashboardDateFiltersBarProps = {
  activeTabId: string;
};

export const DashboardDateFiltersBar = ({
  activeTabId,
}: DashboardDateFiltersBarProps) => {
  const { t } = useLingui();
  const dateFilters = useDashboardDateFilters();
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);
  const visibleDateFilters = filterDashboardDateFiltersBoundToWidgets({
    dateFilters,
    widgets: activeTab.widgets,
  });

  if (!isNonEmptyArray(visibleDateFilters)) {
    return null;
  }

  return (
    <StyledBar aria-label={t`Dashboard filters`} role="group">
      <StyledChips>
        {visibleDateFilters.map(({ id }) => (
          <DashboardDateFilterChip key={id} filterId={id} />
        ))}
      </StyledChips>
      <DashboardDateFiltersResetButton />
    </StyledBar>
  );
};
