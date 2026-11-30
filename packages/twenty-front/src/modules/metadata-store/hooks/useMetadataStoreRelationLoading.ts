import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { areMetadataRelationsLoaded } from '@/metadata-store/utils/areMetadataRelationsLoaded';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useCallback } from 'react';

export const useMetadataStoreRelationLoading = <
  TParentKey extends LazyLoadedMetadataParentKey,
>(
  metadataEntityKey: TParentKey,
) => {
  const metadataStoreRelationLoading = useAtomFamilyStateValue(
    metadataStoreRelationLoadingState,
    metadataEntityKey,
  );

  const areRelationsLoaded = useCallback(
    ({
      id,
      relations,
    }: {
      id: string;
      relations: readonly LazyLoadedMetadataRelation<TParentKey>[];
    }) =>
      areMetadataRelationsLoaded({
        relationLoading: metadataStoreRelationLoading,
        id,
        relations,
      }),
    [metadataStoreRelationLoading],
  );

  return { areRelationsLoaded };
};
