import { type Store } from 'jotai/vanilla/store';
import { ContextStorePageType } from 'twenty-shared/types';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';

export const getOpenRecordIndexViewId = (store: Store) => {
  const instance = { instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID };
  const pageType = store.get(
    contextStoreCurrentPageTypeComponentState.atomFamily(instance),
  );

  return pageType === ContextStorePageType.Index
    ? store.get(contextStoreCurrentViewIdComponentState.atomFamily(instance))
    : undefined;
};
