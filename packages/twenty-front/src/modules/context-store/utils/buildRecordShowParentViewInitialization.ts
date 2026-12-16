import { type Store } from 'jotai/vanilla/store';

import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { type ContextStoreRecordShowParentView } from '@/context-store/types/ContextStoreRecordShowParentView';

export const buildRecordShowParentViewInitialization =
  ({
    store,
    parentView,
  }: {
    store: Store;
    parentView: ContextStoreRecordShowParentView | null | undefined;
  }): OnDestinationPageInitialization =>
  (destinationPageId) =>
    store.set(
      contextStoreRecordShowParentViewComponentState.atomFamily({
        instanceId: destinationPageId,
      }),
      parentView,
    );
