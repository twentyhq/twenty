import { ApolloClient, ApolloLink, InMemoryCache, gql } from '@apollo/client';
import { of } from 'rxjs';

import { refetchActiveQueries } from '@/apollo/utils/refetchActiveQueries';

const FIND_MANY_PEOPLE = gql`
  query FindManyPeople($first: Int) {
    people(first: $first) {
      id
    }
  }
`;

const buildApolloClient = () => {
  const requestedVariables: Record<string, unknown>[] = [];

  const apolloClient = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      requestedVariables.push(operation.variables);

      return of({ data: { people: [{ __typename: 'Person', id: '1' }] } });
    }),
  });

  return { apolloClient, requestedVariables };
};

describe('refetchActiveQueries', () => {
  it('refetches the active queries matching a name and leaves the skipped ones alone', async () => {
    const { apolloClient, requestedVariables } = buildApolloClient();

    const activeSubscription = apolloClient
      .watchQuery({ query: FIND_MANY_PEOPLE, variables: { first: 1 } })
      .subscribe(() => undefined);
    const skippedSubscription = apolloClient
      .watchQuery({
        query: FIND_MANY_PEOPLE,
        variables: { first: 2 },
        fetchPolicy: 'standby',
      })
      .subscribe(() => undefined);

    await refetchActiveQueries(apolloClient, ['FindManyPeople']);

    expect(requestedVariables).toEqual([{ first: 1 }, { first: 1 }]);

    activeSubscription.unsubscribe();
    skippedSubscription.unsubscribe();
  });

  it('matches queries by document as well as by name', async () => {
    const { apolloClient, requestedVariables } = buildApolloClient();

    const activeSubscription = apolloClient
      .watchQuery({ query: FIND_MANY_PEOPLE, variables: { first: 1 } })
      .subscribe(() => undefined);

    await refetchActiveQueries(apolloClient, [FIND_MANY_PEOPLE]);

    expect(requestedVariables).toHaveLength(2);

    activeSubscription.unsubscribe();
  });
});
