import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { getWidgetViewObjectMetadataIds } from '@/page-layout/utils/getWidgetViewObjectMetadataIds';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';

export const PageLayoutWidgetViewsLoader = () => {
  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const pageLayoutDraft = useAtomComponentStateValue(
    pageLayoutDraftComponentState,
  );
  const pageLayoutPersisted = useAtomComponentStateValue(
    pageLayoutPersistedComponentState,
  );

  const views = useAtomStateValue(viewsSelector);

  const pageLayoutTabs = isPageLayoutInEditMode
    ? pageLayoutDraft.tabs
    : (pageLayoutPersisted?.tabs ?? []);

  return (
    <ObjectViewsLoadEffect
      objectMetadataIds={getWidgetViewObjectMetadataIds({
        widgets: pageLayoutTabs.flatMap((tab) => tab.widgets),
        views,
      })}
    />
  );
};
