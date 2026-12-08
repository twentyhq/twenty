import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { useUpdateDraftDashboardDateFilter } from '@/page-layout/dashboard-filters/hooks/useUpdateDraftDashboardDateFilter';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useSetChartDashboardDateFilterBinding = () => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const pageLayoutEditingWidgetIdState = useAtomComponentStateCallbackState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const { updateDraftDashboardDateFilter } =
    useUpdateDraftDashboardDateFilter(pageLayoutId);
  const store = useStore();

  const setChartDashboardDateFilterBinding = ({
    filterId,
    fieldMetadataId,
    label,
  }: {
    filterId: string;
    fieldMetadataId: string | null;
    label?: string;
  }) => {
    const widgetId = store.get(pageLayoutEditingWidgetIdState);

    if (!isDefined(widgetId)) {
      return;
    }

    updateDraftDashboardDateFilter({
      filterId,
      edit: {
        ...(isDefined(label) ? { label } : {}),
        widgetBindings: {
          [widgetId]: isDefined(fieldMetadataId)
            ? { fieldMetadataId, objectMetadataId: objectMetadataItem.id }
            : null,
        },
      },
    });
  };

  return { setChartDashboardDateFilterBinding };
};
