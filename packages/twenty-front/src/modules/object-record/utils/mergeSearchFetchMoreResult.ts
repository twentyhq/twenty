import { isDefined } from 'twenty-shared/utils';
import {
  type SearchQuery,
  type SearchQueryVariables,
} from '~/generated/graphql';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

// Apollo merges a fetchMore page into the query's variables at response time,
// so a page requested for another search or an already extended list is dropped.
export const mergeSearchFetchMoreResult = ({
  previousResult,
  fetchMoreResult,
  requestVariables,
  currentVariables,
}: {
  previousResult: SearchQuery;
  fetchMoreResult: SearchQuery | undefined;
  requestVariables: SearchQueryVariables;
  currentVariables: SearchQueryVariables;
}): SearchQuery => {
  const { after, ...requestSearchVariables } = requestVariables;

  const isNextPageOfCurrentList =
    isDeeplyEqual(requestSearchVariables, currentVariables) &&
    previousResult?.search?.pageInfo?.endCursor === after;

  if (!isDefined(fetchMoreResult) || !isNextPageOfCurrentList) {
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
