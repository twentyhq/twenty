import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { LAZY_LOADED_METADATA_RELATION_NAMES } from '@/metadata-store/constants/LazyLoadedMetadataRelationNames';
import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { METADATA_RELATION_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/MetadataRelationLoadRetryDelayInMs';
import { useLazyLoadedMetadataRelationFetchers } from '@/metadata-store/hooks/useLazyLoadedMetadataRelationFetchers';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useUpdateMetadataStoreRelationLoading } from '@/metadata-store/hooks/useUpdateMetadataStoreRelationLoading';
import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import {
  metadataStoreState,
  type MetadataEntityKey,
} from '@/metadata-store/states/metadataStoreState';
import { type LazyLoadedMetadataRelation } from '@/metadata-store/types/LazyLoadedMetadataRelation';
import { isMetadataRelationLoaded } from '@/metadata-store/utils/isMetadataRelationLoaded';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { logError } from '~/utils/logError';
import { sleep } from '~/utils/sleep';

type MetadataRelationTarget = {
  relation: LazyLoadedMetadataRelation;
  parentId: string;
};

const relationLoadsInFlight = new Map<
  LazyLoadedMetadataRelation,
  Map<string, Promise<void>>
>();
const displayedRelationCounts = new Map<
  LazyLoadedMetadataRelation,
  Map<string, number>
>();

const getRelationEntries = <TValue>(
  entriesByRelation: Map<LazyLoadedMetadataRelation, Map<string, TValue>>,
  relation: LazyLoadedMetadataRelation,
) => {
  const relationEntries =
    entriesByRelation.get(relation) ?? new Map<string, TValue>();

  entriesByRelation.set(relation, relationEntries);

  return relationEntries;
};

export const useLoadMetadataRelations = () => {
  const store = useStore();
  const { applyChanges } = useUpdateMetadataStoreDraft();
  const { markRelationAsLoaded, unloadRelation } =
    useUpdateMetadataStoreRelationLoading();
  const relationFetchers = useLazyLoadedMetadataRelationFetchers();

  const getLoadedParentIds = useCallback(
    (relation: LazyLoadedMetadataRelation) => {
      const relationLoading = store.get(
        metadataStoreRelationLoadingState.atomFamily(
          LAZY_LOADED_METADATA_RELATIONS[relation].parentMetadataEntityKey,
        ),
      );

      return Object.keys(relationLoading).filter((parentId) =>
        isMetadataRelationLoaded({ relationLoading, relation, parentId }),
      );
    },
    [store],
  );

  const loadRelation = useCallback(
    ({ relation, parentId }: MetadataRelationTarget): Promise<void> => {
      const loadsInFlight = getRelationEntries(relationLoadsInFlight, relation);
      const loadInFlight = loadsInFlight.get(parentId);

      if (isDefined(loadInFlight)) {
        return loadInFlight;
      }

      const load: Promise<void> = relationFetchers[relation](parentId)
        .then((writeToMetadataStore) => {
          if (loadsInFlight.get(parentId) !== load) {
            return loadsInFlight.get(parentId);
          }

          writeToMetadataStore();
          applyChanges();

          if (
            store.get(metadataStoreState.atomFamily(relation)).status !==
            'up-to-date'
          ) {
            return;
          }

          markRelationAsLoaded({ relation, parentIds: [parentId] });
        })
        .finally(() => {
          if (loadsInFlight.get(parentId) === load) {
            loadsInFlight.delete(parentId);
          }
        });

      loadsInFlight.set(parentId, load);

      return load;
    },
    [store, relationFetchers, applyChanges, markRelationAsLoaded],
  );

  const reloadRelationUntilLoaded = useCallback(
    async ({ relation, parentId }: MetadataRelationTarget) => {
      let shouldLoad = true;

      while (shouldLoad) {
        try {
          await loadRelation({ relation, parentId });
          shouldLoad = false;
        } catch (error) {
          logError(error);
          await sleep(METADATA_RELATION_LOAD_RETRY_DELAY_IN_MS);
          shouldLoad =
            store.get(isCookieAuthActiveState.atom) &&
            getLoadedParentIds(relation).includes(parentId);
        }
      }
    },
    [store, loadRelation, getLoadedParentIds],
  );

  const displayRelation = useCallback(
    ({
      relation,
      parentIds,
    }: {
      relation: LazyLoadedMetadataRelation;
      parentIds: string[];
    }) => {
      const displayedCounts = getRelationEntries(
        displayedRelationCounts,
        relation,
      );

      for (const parentId of parentIds) {
        displayedCounts.set(parentId, (displayedCounts.get(parentId) ?? 0) + 1);
      }

      return () => {
        for (const parentId of parentIds) {
          const displayedCount = displayedCounts.get(parentId) ?? 0;

          if (displayedCount > 1) {
            displayedCounts.set(parentId, displayedCount - 1);
          } else {
            displayedCounts.delete(parentId);
          }
        }
      };
    },
    [],
  );

  const reloadStaleRelations = useCallback(
    async (staleMetadataEntityKeys: MetadataEntityKey[]) => {
      const staleRelations = LAZY_LOADED_METADATA_RELATION_NAMES.filter(
        (relation) =>
          LAZY_LOADED_METADATA_RELATIONS[relation].metadataEntityKeys.some(
            (metadataEntityKey) =>
              staleMetadataEntityKeys.includes(metadataEntityKey),
          ),
      );

      const relationTargetsToReload = staleRelations.flatMap((relation) => {
        unloadRelation({
          relation,
          parentIdsToKeep: new Set(
            getRelationEntries(displayedRelationCounts, relation).keys(),
          ),
        });

        const loadsInFlight = getRelationEntries(
          relationLoadsInFlight,
          relation,
        );
        const parentIdsToReload = [
          ...new Set([
            ...getLoadedParentIds(relation),
            ...loadsInFlight.keys(),
          ]),
        ];

        loadsInFlight.clear();

        return parentIdsToReload.map((parentId) => ({ relation, parentId }));
      });

      await Promise.all(relationTargetsToReload.map(reloadRelationUntilLoaded));
    },
    [unloadRelation, getLoadedParentIds, reloadRelationUntilLoaded],
  );

  return { loadRelation, displayRelation, reloadStaleRelations };
};
