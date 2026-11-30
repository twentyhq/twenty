import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type MetadataEntityKey } from '@/metadata-store/states/metadataStoreState';
import { type MetadataRelationLoading } from '@/metadata-store/types/MetadataRelationLoading';
import { markMetadataRelationsAsLoaded } from '@/metadata-store/utils/markMetadataRelationsAsLoaded';
import { unloadMetadataRelations } from '@/metadata-store/utils/unloadMetadataRelations';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useUpdateMetadataStoreRelationLoading = () => {
  const store = useStore();

  const updateRelationLoading = useCallback(
    ({
      metadataEntityKey,
      update,
    }: {
      metadataEntityKey: MetadataEntityKey;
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
    ({
      metadataEntityKey,
      ids,
      relations,
    }: {
      metadataEntityKey: MetadataEntityKey;
      ids: string[];
      relations: readonly MetadataEntityKey[];
    }) =>
      updateRelationLoading({
        metadataEntityKey,
        update: (relationLoading) =>
          markMetadataRelationsAsLoaded({ relationLoading, ids, relations }),
      }),
    [updateRelationLoading],
  );

  const unloadRelations = useCallback(
    ({
      metadataEntityKey,
      relations,
    }: {
      metadataEntityKey: MetadataEntityKey;
      relations: readonly MetadataEntityKey[];
    }) =>
      updateRelationLoading({
        metadataEntityKey,
        update: (relationLoading) =>
          unloadMetadataRelations({ relationLoading, relations }),
      }),
    [updateRelationLoading],
  );

  return { markRelationsAsLoaded, unloadRelations };
};
