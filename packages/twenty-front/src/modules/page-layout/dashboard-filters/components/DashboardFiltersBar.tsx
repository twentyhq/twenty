import { DashboardFilterOverridesInitializeStateEffect } from '@/page-layout/dashboard-filters/components/DashboardFilterOverridesInitializeStateEffect';
import { DashboardFilterChip } from '@/page-layout/dashboard-filters/components/DashboardFilterChip';
import { DashboardFiltersResetButton } from '@/page-layout/dashboard-filters/components/DashboardFiltersResetButton';
import { useDashboardFilters } from '@/page-layout/dashboard-filters/hooks/useDashboardFilters';
import { getDashboardFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/getDashboardFiltersBoundToWidgets';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { TOUCH_HIDDEN_SCROLLBAR_CSS } from '@/ui/utilities/scroll/styles/TouchHiddenScrollbarCSS';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[10]};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[3]};
`;

const StyledChipsContainer = styled.div`
  align-items: center;
  display: flex;
  min-width: 0;
  overflow-x: hidden;
`;

const StyledChipsScrollWrapper = styled(ScrollWrapper)`
  ${TOUCH_HIDDEN_SCROLLBAR_CSS}
`;

const StyledChips = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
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
          <StyledChipsContainer>
            <StyledChipsScrollWrapper
              componentInstanceId={`dashboard-filters-bar-${currentPageLayout.id}`}
              defaultEnableYScroll={false}
            >
              <StyledChips>
                {boundFilters.map((filter) => (
                  <DashboardFilterChip
                    key={filter.id}
                    placement="bar"
                    filter={filter}
                  />
                ))}
              </StyledChips>
            </StyledChipsScrollWrapper>
          </StyledChipsContainer>
          <DashboardFiltersResetButton
            filterIds={boundFilters.map(({ id }) => id)}
          />
        </StyledBar>
      )}
    </>
  );
};
