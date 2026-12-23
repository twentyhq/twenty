import { mergeSearchFetchMoreResult } from '@/object-record/utils/mergeSearchFetchMoreResult';
import {
  type SearchQuery,
  type SearchQueryVariables,
} from '~/generated/graphql';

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
        iconName: null,
        iconColor: null,
        emoji: null,
        backgroundColor: null,
        tsRankCD: 1,
        tsRank: 1,
      },
    })),
    pageInfo: { __typename: 'SearchResultPageInfo', hasNextPage, endCursor },
  },
});

const getLabels = (searchResult: SearchQuery) =>
  searchResult.search.edges.map((edge) => edge.node.label);

const ALL_OBJECTS_SEARCH_VARIABLES: SearchQueryVariables = {
  searchInput: 'ac',
  limit: 30,
  filter: {},
  includedObjectNameSingulars: ['person', 'company'],
};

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
  const secondPageRequestVariables: SearchQueryVariables = {
    ...ALL_OBJECTS_SEARCH_VARIABLES,
    after: 'cursor-1',
  };

  it('appends the next page after the loaded records', () => {
    const mergedResult = mergeSearchFetchMoreResult({
      previousResult: firstPage,
      fetchMoreResult: secondPage,
      requestVariables: secondPageRequestVariables,
      currentVariables: ALL_OBJECTS_SEARCH_VARIABLES,
    });

    expect(getLabels(mergedResult)).toEqual(['Ada', 'Alan', 'Acme']);
    expect(mergedResult.search.pageInfo).toEqual(secondPage.search.pageInfo);
  });

  it('drops a page requested for another search text', () => {
    const otherSearchResult = buildSearchResult({
      labels: ['Bob'],
      endCursor: 'other-cursor',
      hasNextPage: true,
    });

    expect(
      mergeSearchFetchMoreResult({
        previousResult: otherSearchResult,
        fetchMoreResult: secondPage,
        requestVariables: secondPageRequestVariables,
        currentVariables: {
          ...ALL_OBJECTS_SEARCH_VARIABLES,
          searchInput: 'bo',
        },
      }),
    ).toBe(otherSearchResult);
  });

  it('drops a page requested for another object filter even when the cursors match', () => {
    const peopleFirstPage = buildSearchResult({
      labels: ['Ada', 'Alan'],
      endCursor: 'cursor-1',
      hasNextPage: true,
    });

    expect(
      mergeSearchFetchMoreResult({
        previousResult: peopleFirstPage,
        fetchMoreResult: secondPage,
        requestVariables: secondPageRequestVariables,
        currentVariables: {
          ...ALL_OBJECTS_SEARCH_VARIABLES,
          includedObjectNameSingulars: ['person'],
        },
      }),
    ).toBe(peopleFirstPage);
  });

  it('drops a page that was already appended', () => {
    const mergedResult = mergeSearchFetchMoreResult({
      previousResult: firstPage,
      fetchMoreResult: secondPage,
      requestVariables: secondPageRequestVariables,
      currentVariables: ALL_OBJECTS_SEARCH_VARIABLES,
    });

    expect(
      mergeSearchFetchMoreResult({
        previousResult: mergedResult,
        fetchMoreResult: secondPage,
        requestVariables: secondPageRequestVariables,
        currentVariables: ALL_OBJECTS_SEARCH_VARIABLES,
      }),
    ).toBe(mergedResult);
  });
});
