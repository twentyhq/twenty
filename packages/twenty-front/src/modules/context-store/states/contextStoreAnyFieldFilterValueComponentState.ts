import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreAnyFieldFilterValueComponentState =
  createContextStoreComponentState<string>({
    key: 'contextStoreAnyFieldFilterValueComponentState',
    defaultValue: '',
  });
