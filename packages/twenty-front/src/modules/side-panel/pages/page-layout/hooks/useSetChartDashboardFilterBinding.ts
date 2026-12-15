import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getPageLayoutFiltersWithChartBinding } from '@/side-panel/pages/page-layout/utils/getPageLayoutFiltersWithChartBinding';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const useSetChartDashboardFilterBinding = () => {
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

  const setChartDashboardFilterBinding = ({
    filterId,
    fieldMetadataId,
    newFilter,
  }: {
    filterId: string;
    fieldMetadataId: string | null;
    newFilter?: Pick<
      PageLayoutFilter,
      'label' | 'type' | 'targetObjectMetadataId'
    >;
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
        newFilter,
      }),
    }));

    return true;
  };

  return { setChartDashboardFilterBinding };
};
