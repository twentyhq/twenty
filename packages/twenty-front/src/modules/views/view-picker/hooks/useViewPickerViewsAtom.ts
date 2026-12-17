import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { useCurrentViewAtom } from '@/views/hooks/useCurrentViewAtom';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';
import { atom } from 'jotai';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

export const useViewPickerViewsAtom = () => {
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const currentViewAtom = useCurrentViewAtom();

  const objectViewsAtom =
    viewsFromObjectMetadataItemFamilySelector.selectorFamily({
      objectMetadataItemId: objectMetadataItem.id,
    });

  return useMemo(
    () =>
      atom((get) => {
        const view = get(currentViewAtom);
        const currentView = view?.currentView;
        const scope = view?.viewScope;
        const views = isDefined(view)
          ? (scope?.views ?? get(objectViewsAtom))
          : [];

        return {
          currentView,
          views,
          visibleViews:
            scope?.views ??
            computeViewPickerVisibleViews({
              views,
              currentViewId: currentView?.id,
            }),
          fallbackViewId: scope?.fallbackViewId,
        };
      }),
    [currentViewAtom, objectViewsAtom],
  );
};
