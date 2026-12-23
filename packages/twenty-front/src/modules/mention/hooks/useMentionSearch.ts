import { SEARCH_QUERY } from '@/command-menu/graphql/queries/search';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { filterReadableActiveObjectMetadataItems } from '@/object-metadata/utils/filterReadableActiveObjectMetadataItems';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';
import { useCallback, useMemo } from 'react';
import {
  type SearchQuery,
  type SearchQueryVariables,
} from '~/generated/graphql';
import type { MentionSearchResult } from '@/mention/types/MentionSearchResult';

const MENTION_SEARCH_LIMIT = 50;

export const useMentionSearch = () => {
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();
  const apolloCoreClient = useApolloCoreClient();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const searchableObjectMetadataItems = useMemo(
    () =>
      filterReadableActiveObjectMetadataItems(
        activeObjectMetadataItems,
        objectPermissionsByObjectMetadataId,
      ).filter((item) => !item.isSystem && item.isSearchable),
    [activeObjectMetadataItems, objectPermissionsByObjectMetadataId],
  );

  const objectLabelPluralByNameSingular = useMemo(
    () =>
      Object.fromEntries(
        searchableObjectMetadataItems.map(({ nameSingular, labelPlural }) => [
          nameSingular,
          labelPlural,
        ]),
      ),
    [searchableObjectMetadataItems],
  );

  const objectsToSearch = useMemo(
    () => searchableObjectMetadataItems.map(({ nameSingular }) => nameSingular),
    [searchableObjectMetadataItems],
  );

  const searchMentionRecords = useCallback(
    async (query: string): Promise<MentionSearchResult[]> => {
      const { data } = await apolloCoreClient.query<
        SearchQuery,
        SearchQueryVariables
      >({
        query: SEARCH_QUERY,
        variables: {
          searchInput: query,
          limit: MENTION_SEARCH_LIMIT,
          includedObjectNameSingulars: objectsToSearch,
        },
      });

      const searchRecords = data?.search.edges.map((edge) => edge.node) ?? [];

      return searchRecords.map((searchRecord) => ({
        recordId: searchRecord.recordId,
        objectNameSingular: searchRecord.objectNameSingular,
        objectLabelSingular: searchRecord.objectLabelSingular,
        objectLabelPlural:
          objectLabelPluralByNameSingular[searchRecord.objectNameSingular] ??
          searchRecord.objectLabelSingular,
        label: searchRecord.label,
        imageUrl: searchRecord.imageUrl ?? '',
        avatarGlyph: getRecordSummaryAvatarGlyph(searchRecord.avatarGlyph),
      }));
    },
    [apolloCoreClient, objectsToSearch, objectLabelPluralByNameSingular],
  );

  return { searchMentionRecords, searchableObjectMetadataItems };
};
