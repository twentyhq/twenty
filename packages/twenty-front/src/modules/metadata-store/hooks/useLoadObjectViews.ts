import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { LAZY_LOADED_METADATA_RELATIONS } from '@/metadata-store/constants/LazyLoadedMetadataRelations';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/ObjectViewsLoadRetryDelayInMs';
import { useReplaceViewsDraft } from '@/metadata-store/hooks/useReplaceViewsDraft';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useUpdateMetadataStoreRelationLoading } from '@/metadata-store/hooks/useUpdateMetadataStoreRelationLoading';
import { metadataStoreRelationLoadingState } from '@/metadata-store/states/metadataStoreRelationLoadingState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { areMetadataRelationsLoaded } from '@/metadata-store/utils/areMetadataRelationsLoaded';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { replaceObjectViewsInStoredViews } from '@/metadata-store/utils/replaceObjectViewsInStoredViews';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';
import { sleep } from '~/utils/sleep';

const objectViewsLoadsInFlight = new Map<string, Promise<void>>();
const displayedObjectViewsCounts = new Map<string, number>();

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const { applyChanges } = useUpdateMetadataStoreDraft();
  const { markRelationsAsLoaded, pruneRelationLoading } =
    useUpdateMetadataStoreRelationLoading();
  const { replaceViewsDraft } = useReplaceViewsDraft();

  const getObjectMetadataIdsWithLoadedViews = useCallback(() => {
    const objectsRelationLoading = store.get(
      metadataStoreRelationLoadingState.atomFamily('objectMetadataItems'),
    );

    return Object.keys(objectsRelationLoading).filter((objectMetadataId) =>
      areMetadataRelationsLoaded({
        relationLoading: objectsRelationLoading,
        id: objectMetadataId,
        relations: LAZY_LOADED_METADATA_RELATIONS.objectMetadataItems,
      }),
    );
  }, [store]);

  const loadObjectViews = useCallback(
    (objectMetadataId: string): Promise<void> => {
      const loadInFlight = objectViewsLoadsInFlight.get(objectMetadataId);

      if (isDefined(loadInFlight)) {
        return loadInFlight;
      }

      const load: Promise<void> = client
        .query({
          query: FindManyViewsDocument,
          variables: { objectMetadataId },
          fetchPolicy: 'network-only',
        })
        .then((result) => {
          if (objectViewsLoadsInFlight.get(objectMetadataId) !== load) {
            return objectViewsLoadsInFlight.get(objectMetadataId);
          }

          if (!isDefined(result.data)) {
            throw new CustomError(
              doNotTranslate('Failed to load object views'),
              'OBJECT_VIEWS_LOAD_FAILED',
            );
          }

          const { flatViews, ...addedViewChildren } = splitViewWithRelated(
            result.data.getViews,
          );

          replaceViewsDraft({
            ...replaceObjectViewsInStoredViews({
              storedViews: getDraftOrCurrentMetadataItems({
                store,
                metadataEntityKey: 'views',
              }),
              objectMetadataId,
              objectViews: flatViews,
            }),
            addedViewChildren,
          });

          applyChanges();

          if (
            store.get(metadataStoreState.atomFamily('views')).status !==
            'up-to-date'
          ) {
            return;
          }

          markRelationsAsLoaded({
            metadataEntityKey: 'objectMetadataItems',
            ids: [objectMetadataId],
            relations: LAZY_LOADED_METADATA_RELATIONS.objectMetadataItems,
          });
        })
        .finally(() => {
          if (objectViewsLoadsInFlight.get(objectMetadataId) === load) {
            objectViewsLoadsInFlight.delete(objectMetadataId);
          }
        });

      objectViewsLoadsInFlight.set(objectMetadataId, load);

      return load;
    },
    [client, store, applyChanges, replaceViewsDraft, markRelationsAsLoaded],
  );

  const reloadObjectViewsUntilLoaded = useCallback(
    async (objectMetadataId: string) => {
      let shouldLoad = true;

      while (shouldLoad) {
        try {
          await loadObjectViews(objectMetadataId);
          shouldLoad = false;
        } catch (error) {
          logError(error);
          await sleep(OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS);
          shouldLoad =
            store.get(isCookieAuthActiveState.atom) &&
            getObjectMetadataIdsWithLoadedViews().includes(objectMetadataId);
        }
      }
    },
    [store, loadObjectViews, getObjectMetadataIdsWithLoadedViews],
  );

  const displayObjectViews = useCallback((objectMetadataIds: string[]) => {
    for (const objectMetadataId of objectMetadataIds) {
      displayedObjectViewsCounts.set(
        objectMetadataId,
        (displayedObjectViewsCounts.get(objectMetadataId) ?? 0) + 1,
      );
    }

    return () => {
      for (const objectMetadataId of objectMetadataIds) {
        const displayedCount =
          displayedObjectViewsCounts.get(objectMetadataId) ?? 0;

        if (displayedCount > 1) {
          displayedObjectViewsCounts.set(objectMetadataId, displayedCount - 1);
        } else {
          displayedObjectViewsCounts.delete(objectMetadataId);
        }
      }
    };
  }, []);

  const reloadObjectViews = useCallback(async () => {
    pruneRelationLoading({
      metadataEntityKey: 'objectMetadataItems',
      idsToKeep: new Set(displayedObjectViewsCounts.keys()),
    });

    const objectMetadataIdsToReload = [
      ...new Set([
        ...getObjectMetadataIdsWithLoadedViews(),
        ...objectViewsLoadsInFlight.keys(),
      ]),
    ];

    objectViewsLoadsInFlight.clear();

    await Promise.all(
      objectMetadataIdsToReload.map(reloadObjectViewsUntilLoaded),
    );
  }, [
    pruneRelationLoading,
    getObjectMetadataIdsWithLoadedViews,
    reloadObjectViewsUntilLoaded,
  ]);

  return { loadObjectViews, reloadObjectViews, displayObjectViews };
};
