import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { useRecordIndexViewScope } from '@/object-record/record-index/hooks/useRecordIndexViewScope';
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
  const viewScope = useRecordIndexViewScope();

  const visibleViews =
    viewScope?.views ??
    computeViewPickerVisibleViews({
      views,
      currentViewId: currentView?.id,
    });

  return {
    visibleViews,
    viewsOnCurrentObject: viewScope?.views ?? views,
    currentView,
  };
};
