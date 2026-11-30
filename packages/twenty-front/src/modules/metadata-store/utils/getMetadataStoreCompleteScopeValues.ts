import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type MetadataStoreScope } from '@/metadata-store/types/MetadataStoreScope';
import { type createStore } from 'jotai';

export const getMetadataStoreCompleteScopeValues = ({
  store,
  scope,
}: {
  store: ReturnType<typeof createStore>;
  scope: MetadataStoreScope;
}): string[] =>
  store.get(metadataStoreState.atomFamily(scope.metadataEntityKey))
    .completeScopes?.[scope.field] ?? [];
