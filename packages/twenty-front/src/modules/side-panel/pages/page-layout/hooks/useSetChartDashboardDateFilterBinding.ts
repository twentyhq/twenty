import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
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
  const pageLayoutPersistedState = useAtomComponentStateCallbackState(
    pageLayoutPersistedComponentState,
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
    label,
  }: {
    filterId: string;
    fieldMetadataId: string | null;
    label?: string;
  }) => {
    const widgetId = store.get(pageLayoutEditingWidgetIdState);

    if (!isDefined(widgetId)) {
      return false;
    }

    const savedFilterIds = (
      store.get(pageLayoutPersistedState)?.filters ?? []
    ).map(({ id }) => id);

    setPageLayoutDraft((draft) => ({
      ...draft,
      filters: getPageLayoutFiltersWithChartBinding({
        filters: draft.filters ?? [],
        savedFilterIds,
        filterId,
        widgetId,
        fieldMetadataId,
        label,
      }),
    }));

    return true;
  };

  return { setChartDashboardDateFilterBinding };
};
