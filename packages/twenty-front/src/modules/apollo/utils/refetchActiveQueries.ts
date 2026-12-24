import { type ApolloClient, type RefetchQueryDescriptor } from '@apollo/client';

// Matching by name or document also picks up skipped (standby) queries, which
// "include: 'active'" leaves out, and a refetch turns them into live queries.
export const refetchActiveQueries = (
  apolloClient: ApolloClient,
  include: RefetchQueryDescriptor[],
) =>
  apolloClient.refetchQueries({
    include,
    onQueryUpdated: (observableQuery) =>
      observableQuery.options.fetchPolicy !== 'standby',
  });
