import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { markMetadataRelationsAsLoaded } from '@/metadata-store/utils/markMetadataRelationsAsLoaded';
import { pruneMetadataRelationLoading } from '@/metadata-store/utils/pruneMetadataRelationLoading';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useUpdateMetadataStoreRelationLoading = () => {
  const store = useStore();

  const updateRelationLoading = useCallback(
    ({
      metadataEntityKey,
      update,
    }: {
      metadataEntityKey: LazyLoadedMetadataParentKey;
      update: (
        relationLoading: MetadataRelationLoading,
      ) => MetadataRelationLoading;
    }) => {
      const relationLoadingAtom =
        metadataStoreRelationLoadingState.atomFamily(metadataEntityKey);
      const relationLoading = store.get(relationLoadingAtom);
      const updatedRelationLoading = update(relationLoading);

      if (updatedRelationLoading !== relationLoading) {
        store.set(relationLoadingAtom, updatedRelationLoading);
      }
    },
    [store],
  );

  const markRelationsAsLoaded = useCallback(
    <TParentKey extends LazyLoadedMetadataParentKey>({
      metadataEntityKey,
      ids,
      relations,
    }: {
      metadataEntityKey: TParentKey;
      ids: string[];
      relations: readonly LazyLoadedMetadataRelation<TParentKey>[];
    }) =>
      updateRelationLoading({
        metadataEntityKey,
        update: (relationLoading) =>
          markMetadataRelationsAsLoaded({ relationLoading, ids, relations }),
      }),
    [updateRelationLoading],
  );

  const pruneRelationLoading = useCallback(
    ({
      metadataEntityKey,
      existingIds,
    }: {
      metadataEntityKey: LazyLoadedMetadataParentKey;
      existingIds: Set<string>;
    }) =>
      updateRelationLoading({
        metadataEntityKey,
        update: (relationLoading) =>
          pruneMetadataRelationLoading({ relationLoading, existingIds }),
      }),
    [updateRelationLoading],
  );

  return { markRelationsAsLoaded, pruneRelationLoading };
};
