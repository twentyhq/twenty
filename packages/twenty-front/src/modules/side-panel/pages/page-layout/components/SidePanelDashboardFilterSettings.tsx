import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { DashboardFilterSettingsFooter } from '@/side-panel/pages/page-layout/components/DashboardFilterSettingsFooter';
import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartWidgetsBoundToDashboardFilter } from '@/side-panel/pages/page-layout/utils/getChartWidgetsBoundToDashboardFilter';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledListContainer = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
`;

export const SidePanelDashboardFilterSettings = () => {
  const { t } = useLingui();
  const { pageLayoutId, targetRecordIdentifier } =
    usePageLayoutSidePanelTarget();
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const dashboardFilterEditingId = useAtomComponentStateValue(
    dashboardFilterEditingIdComponentState,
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

  const filter = filters.find(({ id }) => id === dashboardFilterEditingId);

  if (!isDefined(filter)) {
    return null;
  }

  const boundChartWidgets = getChartWidgetsBoundToDashboardFilter({
    filter,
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
      <StyledListContainer>
        <SidePanelList
          selectableItemIds={boundChartWidgets.map(({ id }) => id)}
          noResults={!isNonEmptyArray(boundChartWidgets)}
          noResultsText={t`No connected widgets`}
        >
          <SidePanelGroup heading={t`Used by`}>
            {boundChartWidgets.map(({ id, title, tabId, graphType }) => {
              const handleClick = () =>
                handleBoundChartClick({ widgetId: id, tabId, title });

              return (
                <SelectableListItem key={id} itemId={id} onEnter={handleClick}>
                  <CommandMenuItem
                    id={id}
                    Icon={GRAPH_TYPE_INFORMATION[graphType].icon}
                    label={title}
                    onClick={handleClick}
                  />
                </SelectableListItem>
              );
            })}
          </SidePanelGroup>
        </SidePanelList>
      </StyledListContainer>
      <DashboardFilterSettingsFooter
        pageLayoutId={pageLayoutId}
        filterId={filter.id}
      />
    </StyledContainer>
  );
};
