import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { DashboardDateFiltersResetButton } from '@/page-layout/dashboard-filters/components/DashboardDateFiltersResetButton';
import { dashboardViewerFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardViewerFiltersComponentSelector';
import { getDashboardDateFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardDateFiltersBoundToWidgets';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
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
  const viewerFilters = useAtomComponentSelectorValue(
    dashboardViewerFiltersComponentSelector,
  );
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);

  const dateFilters = getDashboardDateFiltersBoundToWidgets({
    filters: viewerFilters,
    widgets: activeTab.widgets,
  });

  if (!isNonEmptyArray(dateFilters)) {
    return null;
  }

  return (
    <StyledBar aria-label={t`Dashboard filters`} role="group">
      <StyledChips>
        {dateFilters.map((dateFilter) => (
          <DashboardDateFilterChip
            key={dateFilter.id}
            dateFilter={dateFilter}
          />
        ))}
      </StyledChips>
      <DashboardDateFiltersResetButton
        filterIds={dateFilters.map(({ id }) => id)}
      />
    </StyledBar>
  );
};
