import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { type FlatView } from '@/metadata-store/types/FlatView';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { isViewLoaded } from '@/views/utils/isViewLoaded';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

type ViewChildMetadataEntityKey =
  | 'viewFields'
  | 'viewFilters'
  | 'viewSorts'
  | 'viewGroups'
  | 'viewFilterGroups'
  | 'viewFieldGroups';

const objectViewsLoadsInFlight = new Map<string, Promise<void>>();
const displayedObjectViewsCounts = new Map<string, number>();

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const { replaceDraft, updateInDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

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

          const storedViews = getDraftOrCurrentMetadataItems({
            store,
            metadataEntityKey: 'views',
          });
          const replacedViewIds = new Set([
            ...storedViews
              .filter((view) => view.objectMetadataId === objectMetadataId)
              .map((view) => view.id),
            ...flatViews.map((view) => view.id),
          ]);

          const replaceViewChildren = <
            TMetadataEntityKey extends ViewChildMetadataEntityKey,
          >(
            metadataEntityKey: TMetadataEntityKey,
            children: MetadataEntityTypeMap[TMetadataEntityKey][],
          ) =>
            replaceDraft(metadataEntityKey, [
              ...getDraftOrCurrentMetadataItems({
                store,
                metadataEntityKey,
              }).filter(
                (child) =>
                  !replacedViewIds.has(
                    (child as { viewId?: string | null }).viewId ?? '',
                  ),
              ),
              ...children,
            ]);

          replaceDraft('views', [
            ...storedViews.filter(
              (view) => view.objectMetadataId !== objectMetadataId,
            ),
            ...flatViews,
          ]);
          replaceViewChildren('viewFields', flatViewFields);
          replaceViewChildren('viewFilters', flatViewFilters);
          replaceViewChildren('viewSorts', flatViewSorts);
          replaceViewChildren('viewGroups', flatViewGroups);
          replaceViewChildren('viewFilterGroups', flatViewFilterGroups);
          replaceViewChildren('viewFieldGroups', flatViewFieldGroups);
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
    [client, store, replaceDraft, applyChanges],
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

  const markObjectViewsAsNotLoaded = useCallback(
    (isUnloadedObject: (objectMetadataId: string) => boolean) => {
      const viewsToUnload = (
        store.get(metadataStoreState.atomFamily('views')).current as FlatView[]
      ).filter(
        (view) => isUnloadedObject(view.objectMetadataId) && isViewLoaded(view),
      );

      if (viewsToUnload.length === 0) {
        return;
      }

      updateInDraft(
        'views',
        viewsToUnload.map((view) => ({
          ...view,
          viewFieldIds: undefined,
          viewFilterIds: undefined,
          viewSortIds: undefined,
          viewGroupIds: undefined,
          viewFilterGroupIds: undefined,
          viewFieldGroupIds: undefined,
        })),
      );
      applyChanges();
    },
    [store, updateInDraft, applyChanges],
  );

  // Displayed objects keep rendering their cached views while they reload; the others load again when displayed.
  const reloadStaleObjectViews = useCallback(async () => {
    const displayedObjectMetadataIds = [...displayedObjectViewsCounts.keys()];

    markObjectViewsAsNotLoaded(
      (objectMetadataId) =>
        !displayedObjectMetadataIds.includes(objectMetadataId),
    );

    objectViewsLoadsInFlight.clear();

    await Promise.all(
      displayedObjectMetadataIds.map((objectMetadataId) =>
        loadObjectViews(objectMetadataId).catch((error) => {
          logError(error);
          markObjectViewsAsNotLoaded(
            (viewObjectMetadataId) => viewObjectMetadataId === objectMetadataId,
          );
        }),
      ),
    );
  }, [loadObjectViews, markObjectViewsAsNotLoaded]);

  return { loadObjectViews, displayObjectViews, reloadStaleObjectViews };
};
