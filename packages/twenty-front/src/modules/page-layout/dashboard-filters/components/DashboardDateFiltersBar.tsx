import { DashboardDateFilterChip } from '@/page-layout/dashboard-filters/components/DashboardDateFilterChip';
import { getDashboardDateFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardDateFiltersBoundToWidgets';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

type DashboardDateFiltersBarProps = {
  activeTabId: string;
};

export const DashboardDateFiltersBar = ({
  activeTabId,
}: DashboardDateFiltersBarProps) => {
  const { t } = useLingui();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);

  const dateFilters = getDashboardDateFiltersBoundToWidgets({
    filters: currentPageLayout.filters ?? [],
    widgets: activeTab.widgets,
  });

  if (!isNonEmptyArray(dateFilters)) {
    return null;
  }

  return (
    <StyledBar aria-label={t`Dashboard filters`} role="group">
      {dateFilters.map((dateFilter) => (
        <DashboardDateFilterChip key={dateFilter.id} dateFilter={dateFilter} />
      ))}
    </StyledBar>
  );
};
