import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { SidePanelOptionsDropdown } from '@/side-panel/components/SidePanelOptionsDropdown';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { DashboardDateFilterNameInput } from '@/side-panel/pages/page-layout/components/DashboardDateFilterNameInput';
import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartWidgetsBoundToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/getChartWidgetsBoundToDashboardDateFilter';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useId } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash } from 'twenty-ui/icon';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

const StyledWidgets = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

export const SidePanelDashboardDateFilterSettings = () => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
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
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();
  const setPageLayoutEditingWidgetId = useSetAtomComponentState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const optionsDropdownId = useId();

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

  const handleChartWidgetClick = ({
    widgetId,
    title,
  }: {
    widgetId: string;
    title: string;
  }) => {
    closeAnyOpenDropdown();
    setPageLayoutEditingWidgetId(widgetId);
    navigatePageLayoutSidePanel({
      sidePanelPage: SidePanelPages.DashboardChartSettings,
      pageTitle: title,
      resetNavigationStack: true,
    });
  };

  const handleDelete = () => {
    closeSidePanelMenu();
    updateDraftDashboardDateFilter({
      filterId: dateFilter.id,
      edit: { isDeleted: true },
    });
  };

  return (
    <StyledContainer>
      <StyledContent>
        <DashboardDateFilterNameInput
          key={dateFilter.id}
          filterId={dateFilter.id}
        />
        <StyledWidgets role="group" aria-label={t`Used by`}>
          <span>{t`Used by`}</span>
          {isNonEmptyArray(boundChartWidgets) ? (
            boundChartWidgets.map(({ id, title, graphType }) => {
              const Icon = GRAPH_TYPE_INFORMATION[graphType].icon;

              return (
                <ListItem
                  key={id}
                  render={<button type="button" />}
                  startIcon={<Icon />}
                  onClick={() =>
                    handleChartWidgetClick({ widgetId: id, title })
                  }
                >
                  {title}
                </ListItem>
              );
            })
          ) : (
            <StyledDescription>{t`No connected widgets`}</StyledDescription>
          )}
        </StyledWidgets>
      </StyledContent>
      <SidePanelFooter
        actions={[
          <SidePanelOptionsDropdown
            key="options"
            dropdownId={optionsDropdownId}
          >
            <Dropdown.ActionItem
              onClick={handleDelete}
              startIcon={<IconTrash />}
              color="danger"
            >
              {t`Delete dashboard filter`}
            </Dropdown.ActionItem>
          </SidePanelOptionsDropdown>,
        ]}
      />
    </StyledContainer>
  );
};
