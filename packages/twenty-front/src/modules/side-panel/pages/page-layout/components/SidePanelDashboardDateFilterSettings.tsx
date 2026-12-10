import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { DashboardDateFilterSettingsFooter } from '@/side-panel/pages/page-layout/components/DashboardDateFilterSettingsFooter';
import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartWidgetsBoundToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/getChartWidgetsBoundToDashboardDateFilter';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledBoundCharts = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  padding: ${themeCssVariables.spacing[3]};
`;

export const SidePanelDashboardDateFilterSettings = () => {
  const { t } = useLingui();
  const { pageLayoutId, targetRecordIdentifier } =
    usePageLayoutSidePanelTarget();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const dateFilters = useAtomComponentSelectorValue(
    dashboardDraftDateFiltersComponentSelector,
    pageLayoutId,
  );
  const dashboardDateFilterEditingId = useAtomComponentStateValue(
    dashboardDateFilterEditingIdComponentState,
    pageLayoutId,
  );
  const setPageLayoutEditingWidgetId = useSetAtomComponentState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const tabListInstanceId = getTabListInstanceIdFromPageLayoutAndRecord({
    pageLayoutId,
    layoutType: pageLayoutDraft.type,
    targetRecordIdentifier,
  });
  const setActiveTabId = useSetAtomComponentState(
    activeTabIdComponentState,
    tabListInstanceId,
  );
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();

  const dateFilter = dateFilters.find(
    ({ id }) => id === dashboardDateFilterEditingId,
  );

  if (!isDefined(dateFilter)) {
    return null;
  }

  const boundChartWidgets = getChartWidgetsBoundToDashboardDateFilter({
    dateFilter,
    tabs: pageLayoutDraft.tabs,
  });

  const handleBoundChartClick = ({
    widgetId,
    tabId,
    title,
  }: {
    widgetId: string;
    tabId: string;
    title: string;
  }) => {
    closeAnyOpenDropdown();
    setActiveTabId(tabId);
    setPageLayoutEditingWidgetId(widgetId);
    navigatePageLayoutSidePanel({
      sidePanelPage: SidePanelPages.DashboardChartSettings,
      pageTitle: title,
      resetNavigationStack: true,
    });
  };

  return (
    <StyledContainer>
      <StyledBoundCharts role="group" aria-label={t`Used by`}>
        <span>{t`Used by`}</span>
        {boundChartWidgets.map(({ id, title, tabId, graphType }) => {
          const GraphTypeIcon = GRAPH_TYPE_INFORMATION[graphType].icon;

          return (
            <ListItemButton
              key={id}
              startIcon={<GraphTypeIcon />}
              onClick={() =>
                handleBoundChartClick({ widgetId: id, tabId, title })
              }
            >
              {title}
            </ListItemButton>
          );
        })}
        {!isNonEmptyArray(boundChartWidgets) && (
          <StyledDescription>{t`No connected widgets`}</StyledDescription>
        )}
      </StyledBoundCharts>
      <DashboardDateFilterSettingsFooter
        pageLayoutId={pageLayoutId}
        dateFilterId={dateFilter.id}
      />
    </StyledContainer>
  );
};
