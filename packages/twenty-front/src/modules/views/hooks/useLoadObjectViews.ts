import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { getFullyLoadedOneToManyParentIds } from '@/metadata-store/utils/getFullyLoadedOneToManyParentIds';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

const objectViewsLoadsInFlight = new Map<string, Promise<void>>();
const displayedObjectViewsCounts = new Map<string, number>();

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const {
    replaceOneToManyInDraft,
    removeOrphansFromDraft,
    markOneToManyAsNotFullyLoaded,
    applyChanges,
  } = useUpdateMetadataStoreDraft();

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
            return;
          }

          if (!isDefined(result.data)) {
            throw new CustomError(
              doNotTranslate('Failed to load object views'),
              'OBJECT_VIEWS_LOAD_FAILED',
            );
          }

          const {
            flatViews,
            flatViewFields,
            flatViewFilters,
            flatViewSorts,
            flatViewGroups,
            flatViewFilterGroups,
            flatViewFieldGroups,
          } = splitViewWithRelated(result.data.getViews);
          const viewIds = flatViews.map((view) => view.id);

          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'objectMetadataItems',
            relationName: 'views',
            parentIds: [objectMetadataId],
            children: flatViews,
          });
          removeOrphansFromDraft({ parentMetadataEntityKey: 'views' });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewFields',
            parentIds: viewIds,
            children: flatViewFields,
          });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewFilters',
            parentIds: viewIds,
            children: flatViewFilters,
          });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewSorts',
            parentIds: viewIds,
            children: flatViewSorts,
          });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewGroups',
            parentIds: viewIds,
            children: flatViewGroups,
          });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewFilterGroups',
            parentIds: viewIds,
            children: flatViewFilterGroups,
          });
          replaceOneToManyInDraft({
            parentMetadataEntityKey: 'views',
            relationName: 'viewFieldGroups',
            parentIds: viewIds,
            children: flatViewFieldGroups,
          });

          applyChanges();
        })
        .finally(() => {
          if (objectViewsLoadsInFlight.get(objectMetadataId) === load) {
            objectViewsLoadsInFlight.delete(objectMetadataId);
          }
        });

      objectViewsLoadsInFlight.set(objectMetadataId, load);

      return load;
    },
    [client, replaceOneToManyInDraft, removeOrphansFromDraft, applyChanges],
  );

  const displayObjectViews = useCallback((objectMetadataId: string) => {
    displayedObjectViewsCounts.set(
      objectMetadataId,
      (displayedObjectViewsCounts.get(objectMetadataId) ?? 0) + 1,
    );

    return () => {
      const displayedCount =
        displayedObjectViewsCounts.get(objectMetadataId) ?? 0;

      if (displayedCount > 1) {
        displayedObjectViewsCounts.set(objectMetadataId, displayedCount - 1);
      } else {
        displayedObjectViewsCounts.delete(objectMetadataId);
      }
    };
  }, []);

  // Displayed objects keep rendering their cached views while they reload; the others load again when displayed.
  const reloadStaleObjectViews = useCallback(async () => {
    const displayedObjectMetadataIds = [...displayedObjectViewsCounts.keys()];

    markOneToManyAsNotFullyLoaded({
      parentMetadataEntityKey: 'objectMetadataItems',
      relationName: 'views',
      parentIds: getFullyLoadedOneToManyParentIds({
        store,
        parentMetadataEntityKey: 'objectMetadataItems',
        relationName: 'views',
      }).filter(
        (objectMetadataId) =>
          !displayedObjectMetadataIds.includes(objectMetadataId),
      ),
    });

    objectViewsLoadsInFlight.clear();

    await Promise.all(
      displayedObjectMetadataIds.map((objectMetadataId) =>
        loadObjectViews(objectMetadataId).catch((error) => {
          logError(error);
          markOneToManyAsNotFullyLoaded({
            parentMetadataEntityKey: 'objectMetadataItems',
            relationName: 'views',
            parentIds: [objectMetadataId],
          });
        }),
      ),
    );
  }, [store, loadObjectViews, markOneToManyAsNotFullyLoaded]);

  return { loadObjectViews, displayObjectViews, reloadStaleObjectViews };
};
