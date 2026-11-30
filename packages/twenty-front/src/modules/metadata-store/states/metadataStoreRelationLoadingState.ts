import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { metadataStoreRelationLoadingStorage } from '@/metadata-store/storage/metadataStoreRelationLoadingStorage';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const metadataStoreRelationLoadingState = createAtomFamilyState<
  MetadataRelationLoading,
  MetadataEntityKey
>({
  key: 'metadataStoreRelationLoadingState',
  defaultValue: {},
  storage: metadataStoreRelationLoadingStorage,
  localStorageOptions: { getOnInit: true },
});
