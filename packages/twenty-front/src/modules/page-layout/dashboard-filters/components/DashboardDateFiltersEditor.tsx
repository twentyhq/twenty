import { dashboardDateFilterSelectionComponentSelector } from '@/page-layout/dashboard-filters/states/dashboardDateFilterSelectionComponentSelector';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { DashboardDateFilter } from '@/page-layout/dashboard-filters/components/DashboardDateFilter';
import { DashboardFiltersBar } from '@/page-layout/dashboard-filters/components/DashboardFiltersBar';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { dashboardDateFilterEditingIdComponentState } from '@/page-layout/dashboard-filters/states/dashboardDateFilterEditingIdComponentState';
import { getDraftPageLayoutFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutFilters';
import { isDashboardDateFilterChart } from '@/page-layout/dashboard-filters/utils/isDashboardDateFilterChart';
import { usePageLayoutTabWithVisibleWidgetsOrThrow } from '@/page-layout/hooks/usePageLayoutTabWithVisibleWidgetsOrThrow';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { useNavigatePageLayoutSidePanel } from '@/side-panel/pages/page-layout/hooks/useNavigatePageLayoutSidePanel';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { SidePanelPages } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

type DashboardDateFiltersEditorProps = {
  pageLayoutId: string;
  activeTabId: string;
};

export const DashboardDateFiltersEditor = ({
  pageLayoutId,
  activeTabId,
}: DashboardDateFiltersEditorProps) => {
  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const setDashboardDateFilterEditingId = useSetAtomComponentState(
    dashboardDateFilterEditingIdComponentState,
    pageLayoutId,
  );
  const selection = useAtomComponentSelectorValue(
    dashboardDateFilterSelectionComponentSelector,
    pageLayoutId,
  );
  const { navigatePageLayoutSidePanel } = useNavigatePageLayoutSidePanel();
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);

  const activeTab = usePageLayoutTabWithVisibleWidgetsOrThrow(activeTabId);
  const chartIds = new Set(
    activeTab.widgets
      .filter(({ configuration }) =>
        isDashboardDateFilterChart(configuration.configurationType),
      )
      .map(({ id }) => id),
  );
  const visibleFilters = getDraftPageLayoutFilters(pageLayoutDraft).filter(
    ({ input, bindings }) =>
      input.type === PageLayoutFilterType.DATE &&
      bindings.some(({ pageLayoutWidgetId }) =>
        chartIds.has(pageLayoutWidgetId),
      ),
  );

  if (!isNonEmptyArray(visibleFilters)) {
    return null;
  }

  return (
    <DashboardFiltersBar>
      {visibleFilters.map(({ input, defaultValue, icon, bindings }) => (
        <DashboardDateFilter
          key={input.id}
          filter={{ ...input, icon, bindings }}
          value={defaultValue}
          isSelected={selection?.filterId === input.id}
          onOpen={() => {
            setDashboardDateFilterEditingId(input.id);
            navigatePageLayoutSidePanel({
              sidePanelPage: SidePanelPages.DashboardDateFilterSettings,
              pageTitle: input.label,
              resetNavigationStack: true,
            });
          }}
          onChange={(value) =>
            updateDraftDashboardDateFilter(input.id, { defaultValue: value })
          }
        />
      ))}
    </DashboardFiltersBar>
  );
};
