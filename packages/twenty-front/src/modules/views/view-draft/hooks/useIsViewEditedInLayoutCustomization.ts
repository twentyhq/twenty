import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useIsAllViewsEnabled } from '@/views/hooks/useIsAllViewsEnabled';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';

export const useIsViewEditedInLayoutCustomization = () => {
  const store = useStore();
  const { objectMetadataItem } = useContextStoreObjectMetadataItem();
  const isAllViewsEnabled = useIsAllViewsEnabled(
    objectMetadataItem?.nameSingular,
  );

  const isViewEditedInLayoutCustomization = useCallback(
    (viewId: string) =>
      isAllViewsEnabled &&
      store.get(isLayoutCustomizationModeEnabledState.atom) &&
      store.get(persistedViewsSelector.atom).find(findById(viewId))
        ?.isPrivate === false,
    [isAllViewsEnabled, store],
  );

  return { isViewEditedInLayoutCustomization };
};
