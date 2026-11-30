import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { type LazyLoadedMetadataParentKey } from '@/metadata-store/types/LazyLoadedMetadataParentKey';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { areMetadataRelationsLoaded } from '@/metadata-store/utils/areMetadataRelationsLoaded';
import { useStore } from 'jotai';
import { useCallback } from 'react';

export const useUpdateMetadataStoreRelationLoading = () => {
  const store = useStore();

  const markRelationsAsLoaded = useCallback(
    <TParentKey extends LazyLoadedMetadataParentKey>({
      metadataEntityKey,
      ids,
      relations,
    }: {
      metadataEntityKey: TParentKey;
      ids: string[];
      relations: readonly LazyLoadedMetadataRelation<TParentKey>[];
    }) => {
      const relationLoadingAtom =
        metadataStoreRelationLoadingState.atomFamily(metadataEntityKey);
      const relationLoading = store.get(relationLoadingAtom);
      const idsToMark = ids.filter(
        (id) => !areMetadataRelationsLoaded({ relationLoading, id, relations }),
      );

      if (idsToMark.length === 0) {
        return;
      }

      store.set(relationLoadingAtom, {
        ...relationLoading,
        ...Object.fromEntries(
          idsToMark.map((id) => [
            id,
            {
              ...relationLoading[id],
              ...Object.fromEntries(
                relations.map((relation) => [relation, true]),
              ),
            },
          ]),
        ),
      });
    },
    [store],
  );

  const pruneRelationLoading = useCallback(
    ({
      metadataEntityKey,
      existingIds,
    }: {
      metadataEntityKey: LazyLoadedMetadataParentKey;
      existingIds: Set<string>;
    }) => {
      const relationLoadingAtom =
        metadataStoreRelationLoadingState.atomFamily(metadataEntityKey);
      const relationLoading = store.get(relationLoadingAtom);

      if (Object.keys(relationLoading).every((id) => existingIds.has(id))) {
        return;
      }

      store.set(
        relationLoadingAtom,
        Object.fromEntries(
          Object.entries(relationLoading).filter(([id]) => existingIds.has(id)),
        ),
      );
    },
    [store],
  );

  return { markRelationsAsLoaded, pruneRelationLoading };
};
