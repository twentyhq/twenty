import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { OBJECT_VIEWS_LOAD_RETRY_DELAY_IN_MS } from '@/metadata-store/constants/ObjectViewsLoadRetryDelayInMs';
import { VIEWS_BY_OBJECT_METADATA_ID_SCOPE } from '@/metadata-store/constants/ViewsByObjectMetadataIdScope';
import { useReplaceViewsDraft } from '@/metadata-store/hooks/useReplaceViewsDraft';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { useUpdateViewsCompleteness } from '@/metadata-store/hooks/useUpdateViewsCompleteness';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { getMetadataStoreCompleteScopeValues } from '@/metadata-store/utils/getMetadataStoreCompleteScopeValues';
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

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const { applyChanges } = useUpdateMetadataStoreDraft();
  const { markObjectViewsAsComplete } = useUpdateViewsCompleteness();
  const { replaceViewsDraft } = useReplaceViewsDraft();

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

          markObjectViewsAsComplete({
            objectMetadataId,
            viewIds: flatViews.map((flatView) => flatView.id),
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
    [client, store, applyChanges, replaceViewsDraft, markObjectViewsAsComplete],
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
            getMetadataStoreCompleteScopeValues({
              store,
              scope: VIEWS_BY_OBJECT_METADATA_ID_SCOPE,
            }).includes(objectMetadataId);
        }
      }
    },
    [store, loadObjectViews],
  );

  const reloadObjectViews = useCallback(async () => {
    const objectMetadataIdsToReload = [
      ...new Set([
        ...getMetadataStoreCompleteScopeValues({
          store,
          scope: VIEWS_BY_OBJECT_METADATA_ID_SCOPE,
        }),
        ...objectViewsLoadsInFlight.keys(),
      ]),
    ];

    objectViewsLoadsInFlight.clear();

    await Promise.all(
      objectMetadataIdsToReload.map(reloadObjectViewsUntilLoaded),
    );
  }, [store, reloadObjectViewsUntilLoaded]);

  return { loadObjectViews, reloadObjectViews };
};
