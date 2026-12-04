import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreNumberOfSelectedRecordsComponentState =
  createContextStoreComponentState<number>({
    key: 'contextStoreNumberOfSelectedRecordsComponentState',
    defaultValue: 0,
  });
