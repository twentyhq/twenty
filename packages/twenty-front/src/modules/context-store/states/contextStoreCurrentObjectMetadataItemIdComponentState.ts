import { createContextStoreComponentState } from '@/context-store/utils/createContextStoreComponentState';

export const contextStoreCurrentObjectMetadataItemIdComponentState =
  createContextStoreComponentState<string | undefined>({
    key: 'contextStoreCurrentObjectMetadataItemIdComponentState',
    defaultValue: undefined,
  });
