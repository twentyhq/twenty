import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath } from 'twenty-shared/types';
import { findById, isDefined } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { usePerformViewApiPersist } from '@/views/hooks/internal/usePerformViewApiPersist';
import { persistedViewsSelector } from '@/views/states/selectors/persistedViewsSelector';
import { EMPTY_VIEW_LIST_DRAFT } from '@/views/view-draft/constants/EmptyViewListDraft';
import { viewDraftsState } from '@/views/view-draft/states/viewDraftsState';
import { viewListDraftState } from '@/views/view-draft/states/viewListDraftState';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useDiscardLayoutCustomizationViewDrafts = () => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const { performViewApiDestroy } = usePerformViewApiPersist();

  const discardLayoutCustomizationViewDrafts = useCallback(() => {
    const { createdViewIds, initialViewId } = store.get(
      viewListDraftState.atom,
    );
    const openViewId = store.get(
      contextStoreCurrentViewIdComponentState.atomFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
    );

    store.set(viewDraftsState.atom, {});
    store.set(viewListDraftState.atom, EMPTY_VIEW_LIST_DRAFT);

    if (isDefined(openViewId) && createdViewIds.includes(openViewId)) {
      const initialView = store
        .get(persistedViewsSelector.atom)
        .find(findById(initialViewId ?? ''));
      const objectMetadataItem = store
        .get(objectMetadataItemsSelector.atom)
        .find(findById(initialView?.objectMetadataId ?? ''));

      if (isDefined(initialView) && isDefined(objectMetadataItem)) {
        navigateApp(
          AppPath.RecordIndexPage,
          { objectNamePlural: objectMetadataItem.namePlural },
          { viewId: initialView.id },
        );
      }
    }

    createdViewIds.forEach((viewId) => performViewApiDestroy({ id: viewId }));
  }, [navigateApp, performViewApiDestroy, store]);

  return { discardLayoutCustomizationViewDrafts };
};
