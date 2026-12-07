import { mergeSearchFetchMoreResult } from '@/object-record/utils/mergeSearchFetchMoreResult';
import { type SearchQuery } from '~/generated/graphql';

const buildSearchResult = ({
  labels,
  endCursor,
  hasNextPage,
}: {
  labels: string[];
  endCursor: string;
  hasNextPage: boolean;
}): SearchQuery => ({
  search: {
    __typename: 'SearchResultConnection',
    edges: labels.map((label) => ({
      __typename: 'SearchResultEdge',
      cursor: label,
      node: {
        __typename: 'SearchRecord',
        recordId: label,
        objectNameSingular: 'person',
        objectLabelSingular: 'Person',
        label,
        imageUrl: null,
        tsRankCD: 1,
        tsRank: 1,
      },
    })),
    pageInfo: { __typename: 'SearchResultPageInfo', hasNextPage, endCursor },
  },
});

const getLabels = (searchResult: SearchQuery) =>
  searchResult.search.edges.map((edge) => edge.node.label);

describe('mergeSearchFetchMoreResult', () => {
  const firstPage = buildSearchResult({
    labels: ['Ada', 'Alan'],
    endCursor: 'cursor-1',
    hasNextPage: true,
  });
  const secondPage = buildSearchResult({
    labels: ['Acme'],
    endCursor: 'cursor-2',
    hasNextPage: false,
  });

  it('appends the next page after the loaded records', () => {
    const mergedResult = mergeSearchFetchMoreResult({
      previousResult: firstPage,
      fetchMoreResult: secondPage,
      after: 'cursor-1',
    });

    expect(getLabels(mergedResult)).toEqual(['Ada', 'Alan', 'Acme']);
    expect(mergedResult.search.pageInfo).toEqual(secondPage.search.pageInfo);
  });

  it('drops a page requested for another search', () => {
    const otherSearchResult = buildSearchResult({
      labels: ['Bob'],
      endCursor: 'other-cursor',
      hasNextPage: true,
    });

    expect(
      mergeSearchFetchMoreResult({
        previousResult: otherSearchResult,
        fetchMoreResult: secondPage,
        after: 'cursor-1',
      }),
    ).toBe(otherSearchResult);
  });

  it('drops a page that was already appended', () => {
    const mergedResult = mergeSearchFetchMoreResult({
      previousResult: firstPage,
      fetchMoreResult: secondPage,
      after: 'cursor-1',
    });

    expect(
      mergeSearchFetchMoreResult({
        previousResult: mergedResult,
        fetchMoreResult: secondPage,
        after: 'cursor-1',
      }),
    ).toBe(mergedResult);
  });
});
