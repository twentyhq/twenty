import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { markMetadataRelationAsLoaded } from '@/metadata-store/utils/markMetadataRelationAsLoaded';
import { unloadMetadataRelation } from '@/metadata-store/utils/unloadMetadataRelation';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useUpdateMetadataStoreRelationLoading = () => {
  const store = useStore();

  const updateRelationLoading = useCallback(
    ({
      relation,
      update,
    }: {
      relation: LazyLoadedMetadataRelation;
      update: (
        relationLoading: MetadataRelationLoading,
      ) => MetadataRelationLoading;
    }) => {
      const relationLoadingAtom = metadataStoreRelationLoadingState.atomFamily(
        LAZY_LOADED_METADATA_RELATIONS[relation].parentMetadataEntityKey,
      );
      const relationLoading = store.get(relationLoadingAtom);
      const updatedRelationLoading = update(relationLoading);

      if (updatedRelationLoading !== relationLoading) {
        store.set(relationLoadingAtom, updatedRelationLoading);
      }
    },
    [store],
  );

  const markRelationAsLoaded = useCallback(
    ({
      relation,
      parentIds,
    }: {
      relation: LazyLoadedMetadataRelation;
      parentIds: string[];
    }) =>
      updateRelationLoading({
        relation,
        update: (relationLoading) =>
          markMetadataRelationAsLoaded({
            relationLoading,
            relation,
            parentIds,
          }),
      }),
    [updateRelationLoading],
  );

  const unloadRelation = useCallback(
    ({
      relation,
      parentIdsToKeep,
    }: {
      relation: LazyLoadedMetadataRelation;
      parentIdsToKeep: Set<string>;
    }) =>
      updateRelationLoading({
        relation,
        update: (relationLoading) =>
          unloadMetadataRelation({
            relationLoading,
            relation,
            parentIdsToKeep,
          }),
      }),
    [updateRelationLoading],
  );

  return { markRelationAsLoaded, unloadRelation };
};
