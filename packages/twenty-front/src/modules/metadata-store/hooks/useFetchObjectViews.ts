import { useReplaceViewsDraft } from '@/metadata-store/hooks/useReplaceViewsDraft';
import { type LazyLoadedMetadataRelationFetcher } from '@/metadata-store/types/LazyLoadedMetadataRelationFetcher';
import { getDraftOrCurrentMetadataItems } from '@/metadata-store/utils/getDraftOrCurrentMetadataItems';
import { replaceObjectViewsInStoredViews } from '@/metadata-store/utils/replaceObjectViewsInStoredViews';
import { splitViewWithRelated } from '@/metadata-store/utils/splitViewWithRelated';
import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { FindManyViewsDocument } from '~/generated-metadata/graphql';

export const useFetchObjectViews = () => {
  const client = useApolloClient();
  const store = useStore();
  const { replaceViewsDraft } = useReplaceViewsDraft();

  const fetchObjectViews: LazyLoadedMetadataRelationFetcher = useCallback(
    async (objectMetadataId) => {
      const result = await client.query({
        query: FindManyViewsDocument,
        variables: { objectMetadataId },
        fetchPolicy: 'network-only',
      });

      if (!isDefined(result.data)) {
        throw new CustomError(
          doNotTranslate('Failed to load object views'),
          'OBJECT_VIEWS_LOAD_FAILED',
        );
      }

      const { flatViews, ...addedViewChildren } = splitViewWithRelated(
        result.data.getViews,
      );

      return () =>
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
    },
    [client, store, replaceViewsDraft],
  );

  return { fetchObjectViews };
};
