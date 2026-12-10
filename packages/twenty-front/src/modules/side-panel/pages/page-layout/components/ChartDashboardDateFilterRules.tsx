import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { dashboardDraftDateFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftDateFiltersComponentSelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { ChartDashboardDateFilterRule } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterRule';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartDashboardDateFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardDateFilterRules';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

type ChartDashboardDateFilterRulesProps = {
  hasRecordFilters: boolean;
};

export const ChartDashboardDateFilterRules = ({
  hasRecordFilters,
}: ChartDashboardDateFilterRulesProps) => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const dateFilters = useAtomComponentSelectorValue(
    dashboardDraftDateFiltersComponentSelector,
    pageLayoutId,
  );

  if (!isDefined(pageLayoutEditingWidgetId)) {
    return null;
  }

  const rules = getChartDashboardDateFilterRules({
    dateFilters,
    widgetId: pageLayoutEditingWidgetId,
    fieldMetadataItems: objectMetadataItem.fields,
  });

  return rules.map(({ filterId, fieldMetadataId }, index) => (
    <ChartDashboardDateFilterRule
      key={filterId}
      widgetId={pageLayoutEditingWidgetId}
      filterId={filterId}
      fieldMetadataId={fieldMetadataId}
      isFirstCondition={!hasRecordFilters && index === 0}
    />
  ));
};
