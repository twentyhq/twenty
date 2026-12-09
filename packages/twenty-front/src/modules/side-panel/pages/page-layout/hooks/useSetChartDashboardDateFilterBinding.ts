import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getPageLayoutFiltersWithChartBinding } from '@/side-panel/pages/page-layout/utils/getPageLayoutFiltersWithChartBinding';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

export const useSetChartDashboardDateFilterBinding = () => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const pageLayoutEditingWidgetIdState = useAtomComponentStateCallbackState(
    pageLayoutEditingWidgetIdComponentState,
    pageLayoutId,
  );
  const setPageLayoutDraft = useSetAtomComponentState(
    pageLayoutDraftComponentState,
    pageLayoutId,
  );
  const store = useStore();

  const setChartDashboardDateFilterBinding = ({
    filterId,
    fieldMetadataId,
  }: {
    filterId: string;
    fieldMetadataId: string | null;
  }) => {
    const widgetId = store.get(pageLayoutEditingWidgetIdState);

    if (!isDefined(widgetId)) {
      return;
    }

    setPageLayoutDraft((draft) => ({
      ...draft,
      filters: isDefined(draft.filters)
        ? getPageLayoutFiltersWithChartBinding({
            filters: draft.filters,
            filterId,
            widgetId,
            fieldMetadataId,
          })
        : draft.filters,
    }));
  };

  return { setChartDashboardDateFilterBinding };
};
