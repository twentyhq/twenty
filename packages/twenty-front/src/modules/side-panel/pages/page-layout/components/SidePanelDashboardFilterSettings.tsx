import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { dashboardFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardFilterEditingIdComponentState';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { SidePanelGroup } from '@/side-panel/components/SidePanelGroup';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { DashboardFilterDefaultValueInput } from '@/side-panel/pages/page-layout/components/DashboardFilterDefaultValueInput';
import { DashboardFilterSettingsFooter } from '@/side-panel/pages/page-layout/components/DashboardFilterSettingsFooter';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import {
  type DashboardFilterBoundWidget,
  getWidgetsBoundToDashboardFilter,
} from '@/side-panel/pages/page-layout/utils/getWidgetsBoundToDashboardFilter';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledDefaultValueSection = styled.div`
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[2]} 0;
`;

const StyledDefaultValueChip = styled.div`
  display: flex;
  padding: ${themeCssVariables.spacing[1]};
`;

const StyledListContainer = styled.div`
  flex: 1;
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

  const boundWidgets = getWidgetsBoundToDashboardFilter({
    filter,
    tabs: pageLayoutDraft.tabs,
  });

  const handleBoundWidgetClick = ({
    id,
    tabId,
    title,
    sidePanelPage,
  }: Pick<
    DashboardFilterBoundWidget,
    'id' | 'tabId' | 'title' | 'sidePanelPage'
  >) => {
    closeAnyOpenDropdown();
    setActiveTabId(tabId);
    setPageLayoutEditingWidgetId(id);
    navigatePageLayoutSidePanel({
      sidePanelPage,
      pageTitle: title,
      resetNavigationStack: true,
    });
  };

  return (
    <StyledContainer>
      <StyledDefaultValueSection>
        <SidePanelGroup heading={t`Default value`}>
          <StyledDefaultValueChip>
            <DashboardFilterDefaultValueInput filter={filter} />
          </StyledDefaultValueChip>
        </SidePanelGroup>
      </StyledDefaultValueSection>
      <StyledListContainer>
        <SidePanelList
          selectableItemIds={boundWidgets.map(({ id }) => id)}
          noResults={!isNonEmptyArray(boundWidgets)}
          noResultsText={t`No connected widgets`}
        >
          <SidePanelGroup heading={t`Used by`}>
            {boundWidgets.map((boundWidget) => {
              const { id, title, Icon } = boundWidget;
              const handleClick = () => handleBoundWidgetClick(boundWidget);

              return (
                <SelectableListItem key={id} itemId={id} onEnter={handleClick}>
                  <CommandMenuItem
                    id={id}
                    Icon={Icon}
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
