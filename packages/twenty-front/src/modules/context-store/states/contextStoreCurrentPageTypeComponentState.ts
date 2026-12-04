import { type ContextStorePageType } from 'twenty-shared/types';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreCurrentPageTypeComponentState =
  createContextStoreComponentState<ContextStorePageType | null>({
    key: 'contextStoreCurrentPageTypeComponentState',
    defaultValue: null,
  });
