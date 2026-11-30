import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { isMetadataRelationLoaded } from '@/metadata-store/utils/isMetadataRelationLoaded';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useCallback } from 'react';

export const useMetadataStoreRelationLoading = (
  relation: LazyLoadedMetadataRelation,
) => {
  const metadataStoreRelationLoading = useAtomFamilyStateValue(
    metadataStoreRelationLoadingState,
    LAZY_LOADED_METADATA_RELATIONS[relation].parentMetadataEntityKey,
  );

  const isRelationLoaded = useCallback(
    (parentId: string) =>
      isMetadataRelationLoaded({
        relationLoading: metadataStoreRelationLoading,
        relation,
        parentId,
      }),
    [metadataStoreRelationLoading, relation],
  );

  return { isRelationLoaded };
};
