import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';

export const useLoadObjectViews = () => {
  const client = useApolloClient();
  const { replaceWithChildrenInDraft, applyChanges } =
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

      replaceWithChildrenInDraft({
        key: 'views',
        isReplaced: (view) => view.objectMetadataId === objectMetadataId,
        items: flatViews,
        childItemsByMetadataEntityKey: {
          viewFields: flatViewFields,
          viewFilters: flatViewFilters,
          viewSorts: flatViewSorts,
          viewGroups: flatViewGroups,
          viewFilterGroups: flatViewFilterGroups,
          viewFieldGroups: flatViewFieldGroups,
        },
      });
      applyChanges();
    },
    [client, replaceWithChildrenInDraft, applyChanges],
  );

  return { loadObjectViews };
};
