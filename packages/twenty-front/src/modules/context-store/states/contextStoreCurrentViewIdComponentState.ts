import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreCurrentViewIdComponentState =
  createContextStoreComponentState<string | undefined>({
    key: 'contextStoreCurrentViewIdComponentState',
    defaultValue: undefined,
  });
