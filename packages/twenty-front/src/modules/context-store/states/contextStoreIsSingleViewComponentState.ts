import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreIsSingleViewComponentState =
  createContextStoreComponentState({
    key: 'contextStoreIsSingleViewComponentState',
    fieldName: 'isSingleView',
  });
