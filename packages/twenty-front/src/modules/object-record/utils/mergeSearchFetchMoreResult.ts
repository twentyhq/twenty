import { isDefined } from 'twenty-shared/utils';
import { type SearchQuery } from '~/generated/graphql';

// Apollo merges a fetchMore page into the query's variables at response time,
// so a page requested for another search or an already extended list is dropped.
export const mergeSearchFetchMoreResult = ({
  previousResult,
  fetchMoreResult,
  after,
}: {
  previousResult: SearchQuery;
  fetchMoreResult: SearchQuery | undefined;
  after: string | null | undefined;
}): SearchQuery => {
  if (
    !isDefined(fetchMoreResult) ||
    previousResult?.search?.pageInfo?.endCursor !== after
  ) {
    return previousResult;
  }

  return {
    ...fetchMoreResult,
    search: {
      ...fetchMoreResult.search,
      edges: [...previousResult.search.edges, ...fetchMoreResult.search.edges],
    },
  };
};
