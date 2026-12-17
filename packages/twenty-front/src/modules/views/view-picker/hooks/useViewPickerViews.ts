import { isArray } from '@sniptt/guards';
import { useAtomValue } from 'jotai';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';

export const useViewPickerViews = () => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { currentView } = useGetCurrentViewOnly();

  const viewsOrScope = useAtomValue(
    objectMetadataItem.nameSingular === StandardObjectNameSingular.InboxThread
      ? inboxViewScopeFamilySelector.selectorFamily({ viewId: currentView?.id })
      : viewsFromObjectMetadataItemFamilySelector.selectorFamily({
          objectMetadataItemId: objectMetadataItem.id,
        }),
  );

  if (isArray(viewsOrScope)) {
    return {
      currentView,
      views: viewsOrScope,
      visibleViews: computeViewPickerVisibleViews({
        views: viewsOrScope,
        currentViewId: currentView?.id,
      }),
    };
  }

  const views = viewsOrScope?.views ?? [];

  return { currentView: viewsOrScope?.currentView, views, visibleViews: views };
};
