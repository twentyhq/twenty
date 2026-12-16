import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getDashboardFilterRules';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

export const useDashboardFilterRules = () => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );

  if (!isDefined(pageLayoutEditingWidgetId)) {
    return { widgetId: undefined, rules: [] };
  }

  return {
    widgetId: pageLayoutEditingWidgetId,
    rules: getDashboardFilterRules({
      filters,
      widgetId: pageLayoutEditingWidgetId,
      fieldMetadataItems: flattenedFieldMetadataItems,
    }),
  };
};
