import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getChartDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardFilterRules';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';

export const useChartDashboardFilterRules = ({
  fieldMetadataItems,
}: {
  fieldMetadataItems: Pick<FieldMetadataItem, 'id' | 'isActive'>[];
}) => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );

  if (!isDefined(pageLayoutEditingWidgetId)) {
    return { widgetId: undefined, rules: [] };
  }

  return {
    widgetId: pageLayoutEditingWidgetId,
    rules: getChartDashboardFilterRules({
      filters,
      widgetId: pageLayoutEditingWidgetId,
      fieldMetadataItems,
    }),
  };
};
