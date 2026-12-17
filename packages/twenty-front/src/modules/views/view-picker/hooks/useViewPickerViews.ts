import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';

export const useViewPickerViews = () => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const { currentView } = useGetCurrentViewOnly();
  const scopedViews = useRecordIndexContextOrUndefined()?.viewPickerViews;
  const views = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  return {
    currentView,
    views: scopedViews ?? views,
    visibleViews:
      scopedViews ??
      computeViewPickerVisibleViews({ views, currentViewId: currentView?.id }),
  };
};
