import { DashboardFilterOverridesInitializeStateEffect } from '@/page-layout/dashboard-filters/components/DashboardFilterOverridesInitializeStateEffect';
import { DashboardFilterChip } from '@/page-layout/dashboard-filters/components/DashboardFilterChip';
import { DashboardFiltersResetButton } from '@/page-layout/dashboard-filters/components/DashboardFiltersResetButton';
import { useDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardFilters';
import { getDashboardFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardFiltersBoundToWidgets';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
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
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();
  const filters = useDashboardFilters();
  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);

  const boundFilters = getDashboardFiltersBoundToWidgets({
    filters,
    widgets: activeTab.widgets,
  });

  return (
    <>
      {!isPageLayoutInEditMode && (
        <DashboardFilterOverridesInitializeStateEffect
          key={currentPageLayout.id}
        />
      )}
      {isNonEmptyArray(boundFilters) && (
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
      )}
    </>
  );
};
