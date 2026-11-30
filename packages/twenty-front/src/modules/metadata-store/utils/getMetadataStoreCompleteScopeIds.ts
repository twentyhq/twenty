import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { type createStore } from 'jotai';

export const getMetadataStoreCompleteScopeIds = ({
  store,
  metadataEntityKey,
}: {
  store: ReturnType<typeof createStore>;
  metadataEntityKey: MetadataEntityKey;
}): string[] =>
  store.get(metadataStoreState.atomFamily(metadataEntityKey))
    .completeScopeIds ?? [];
