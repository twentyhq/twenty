import { metadataStoreRelationLoadingStorage } from '@/metadata-store/storage/metadataStoreRelationLoadingStorage';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const metadataStoreRelationLoadingState = createAtomFamilyState<
  MetadataRelationLoading,
  LazyLoadedMetadataParentKey
>({
  key: 'metadataStoreRelationLoadingState',
  defaultValue: {},
  storage: metadataStoreRelationLoadingStorage,
  localStorageOptions: { getOnInit: true },
});
