import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { getPageLayoutFiltersWithWidgetBinding } from '@/side-panel/pages/page-layout/utils/getPageLayoutFiltersWithWidgetBinding';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';
import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export const useSetDashboardFilterBinding = () => {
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

  const setDashboardFilterBinding = ({
    filterId,
    bindingField,
    newFilter,
  }: {
    filterId: string;
    bindingField: DashboardFilterBindingField | null;
    newFilter?: Pick<
      PageLayoutFilter,
      'label' | 'icon' | 'type' | 'targetObjectMetadataId'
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
      filters: getPageLayoutFiltersWithWidgetBinding({
        filters: draft.filters ?? [],
        savedFilterIds,
        filterId,
        widgetId,
        bindingField,
        newFilter,
      }),
    }));

    return true;
  };

  return { setDashboardFilterBinding };
};
