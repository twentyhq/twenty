import { useContext } from 'react';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { InboxViewContext } from '@/inbox/contexts/InboxViewContext';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';

export const useViewPickerViews = () => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const views = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );
  const { currentView } = useGetCurrentViewOnly();
  const inboxView = useContext(InboxViewContext);

  const visibleViews =
    inboxView?.views ??
    computeViewPickerVisibleViews({
      views,
      currentViewId: currentView?.id,
    });

  return {
    visibleViews,
    viewsOnCurrentObject: inboxView?.views ?? views,
    currentView,
  };
};
