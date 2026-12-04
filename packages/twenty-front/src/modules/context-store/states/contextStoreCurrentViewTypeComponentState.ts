import { type ContextStoreViewType } from '@/context-store/types/ContextStoreViewType';
import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreCurrentViewTypeComponentState =
  createContextStoreComponentState<ContextStoreViewType | null>({
    key: 'contextStoreCurrentViewTypeComponentState',
    defaultValue: null,
  });
