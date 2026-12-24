import { useStore } from 'jotai';
import { useCallback } from 'react';
import { findById } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItem } from '@/context-store/hooks/useContextStoreObjectMetadataItem';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useIsAllViewsEnabled } from '@/views/all-views/hooks/useIsAllViewsEnabled';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useIsViewEditedInLayoutCustomization = () => {
  const store = useStore();
  const { objectMetadataItem } = useContextStoreObjectMetadataItem();
  const isAllViewsEnabled = useIsAllViewsEnabled(
    objectMetadataItem?.nameSingular,
  );

  const hasViewsPermission = useHasPermissionFlag(PermissionFlagType.VIEWS);

  const isViewEditedInLayoutCustomization = useCallback(
    (viewId: string) =>
      isAllViewsEnabled &&
      hasViewsPermission &&
      store.get(isLayoutCustomizationModeEnabledState.atom) &&
      store.get(persistedViewsSelector.atom).find(findById(viewId))
        ?.isPrivate === false,
    [hasViewsPermission, isAllViewsEnabled, store],
  );

  return { isViewEditedInLayoutCustomization };
};
