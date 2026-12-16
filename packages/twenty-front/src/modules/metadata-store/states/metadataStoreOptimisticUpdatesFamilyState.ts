import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataStoreOptimisticUpdate } from '@/metadata-store/types/MetadataStoreOptimisticUpdate';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const metadataStoreOptimisticUpdatesFamilyState = createAtomFamilyState<
  Record<string, MetadataStoreOptimisticUpdate>,
  MetadataEntityKey
>({
  key: 'metadataStoreOptimisticUpdatesFamilyState',
  defaultValue: {},
});
