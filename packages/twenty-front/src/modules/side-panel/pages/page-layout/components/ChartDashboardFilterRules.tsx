import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { ChartDashboardFilterRule } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterRule';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardFilterRules';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

type ChartDashboardFilterRulesProps = {
  hasRecordFilters: boolean;
};

export const ChartDashboardFilterRules = ({
  hasRecordFilters,
}: ChartDashboardFilterRulesProps) => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const dateFilters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );

  if (!isDefined(pageLayoutEditingWidgetId)) {
    return null;
  }

  const rules = getChartDashboardFilterRules({
    dateFilters,
    widgetId: pageLayoutEditingWidgetId,
    fieldMetadataItems: objectMetadataItem.fields,
  });

  return rules.map(({ filterId, fieldMetadataId }, index) => (
    <ChartDashboardFilterRule
      key={filterId}
      widgetId={pageLayoutEditingWidgetId}
      filterId={filterId}
      fieldMetadataId={fieldMetadataId}
      isFirstCondition={!hasRecordFilters && index === 0}
    />
  ));
};
