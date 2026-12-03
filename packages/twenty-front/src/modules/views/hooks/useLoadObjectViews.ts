import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { type MetadataEntityTypeMap } from '@/metadata-store/types/MetadataEntityTypeMap';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';

type ViewChildMetadataEntityKey =
  | 'viewFields'
  | 'viewFilters'
  | 'viewSorts'
  | 'viewGroups'
  | 'viewFilterGroups'
  | 'viewFieldGroups';

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();

  const loadObjectViews = useCallback(
    async (objectMetadataId: string) => {
      const { data } = await client.query({
        query: FindManyViewsDocument,
        variables: { objectMetadataId },
        fetchPolicy: 'network-only',
      });

      if (!isDefined(data)) {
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
      } = splitViewWithRelated(data.getViews);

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
    },
    [client, store, replaceDraft, applyChanges],
  );

  return { loadObjectViews };
};
