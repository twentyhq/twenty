import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const { replaceInDraft, removeOrphansFromDraft, applyChanges } =
    useUpdateMetadataStoreDraft();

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

      const viewIds = flatViews.map((view) => view.id);

      replaceInDraft({
        key: 'views',
        items: flatViews,
        parentIds: [objectMetadataId],
      });
      replaceInDraft({
        key: 'viewFields',
        items: flatViewFields,
        parentIds: viewIds,
      });
      replaceInDraft({
        key: 'viewFilters',
        items: flatViewFilters,
        parentIds: viewIds,
      });
      replaceInDraft({
        key: 'viewSorts',
        items: flatViewSorts,
        parentIds: viewIds,
      });
      replaceInDraft({
        key: 'viewGroups',
        items: flatViewGroups,
        parentIds: viewIds,
      });
      replaceInDraft({
        key: 'viewFilterGroups',
        items: flatViewFilterGroups,
        parentIds: viewIds,
      });
      replaceInDraft({
        key: 'viewFieldGroups',
        items: flatViewFieldGroups,
        parentIds: viewIds,
      });
      removeOrphansFromDraft({ parentMetadataEntityKey: 'views' });
      applyChanges();
    },
    [client, replaceInDraft, removeOrphansFromDraft, applyChanges],
  );

  return { loadObjectViews };
};
