import {
  ApolloClient,
  ApolloLink,
  gql,
  InMemoryCache,
  Observable,
} from '@apollo/client';

import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { reloadLoadedFindManyRecords } from '@/object-record/utils/reloadLoadedFindManyRecords';

const FIND_MANY_PEOPLE_QUERY = gql`
  query FindManyPeople($limit: Int) {
    people(first: $limit) {
      edges {
        node {
          __typename
          id
          city
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

const FIND_MANY_PEOPLE_VARIABLES = { limit: 2 };

const buildPeopleResult = ({
  recordCount,
  city,
}: {
  recordCount: number;
  city: string;
}) => ({
  people: {
    __typename: 'PersonConnection',
    edges: Array.from({ length: recordCount }, (_, index) => ({
      __typename: 'PersonEdge',
      cursor: `cursor-${index}`,
      node: { __typename: 'Person', id: `person-${index}`, city },
    })),
    pageInfo: {
      __typename: 'PageInfo',
      hasNextPage: true,
      endCursor: `cursor-${recordCount - 1}`,
    },
  },
});

const buildApolloClient = ({
  onRequest,
}: {
  onRequest: (apolloClient: ApolloClient) => void;
}) => {
  const requestedLimits: number[] = [];
  const apolloClient: ApolloClient = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          requestedLimits.push(operation.variables.limit);
          onRequest(apolloClient);
          observer.next({
            data: buildPeopleResult({
              recordCount: operation.variables.limit,
              city: 'Reloaded',
            }),
          });
          observer.complete();
        }),
    ),
  });

  return { apolloClient, requestedLimits };
};

const writeLoadedPeople = ({
  apolloClient,
  recordCount,
}: {
  apolloClient: ApolloClient;
  recordCount: number;
}) =>
  apolloClient.writeQuery({
    query: FIND_MANY_PEOPLE_QUERY,
    variables: FIND_MANY_PEOPLE_VARIABLES,
    data: buildPeopleResult({ recordCount, city: 'Loaded' }),
  });

const readLoadedCities = (apolloClient: ApolloClient) =>
  apolloClient
    .readQuery<RecordGqlOperationFindManyResult>({
      query: FIND_MANY_PEOPLE_QUERY,
      variables: FIND_MANY_PEOPLE_VARIABLES,
    })
    ?.people.edges.map(({ node }) => node.city);

describe('reloadLoadedFindManyRecords', () => {
  it('should reload every loaded record and not only the first page', async () => {
    const { apolloClient, requestedLimits } = buildApolloClient({
      onRequest: () => {},
    });

    writeLoadedPeople({ apolloClient: apolloClient, recordCount: 5 });

    await reloadLoadedFindManyRecords({
      apolloClient,
      findManyRecordsQuery: FIND_MANY_PEOPLE_QUERY,
      findManyRecordsVariables: FIND_MANY_PEOPLE_VARIABLES,
      objectNamePlural: 'people',
    });

    expect(requestedLimits).toEqual([5]);
    expect(readLoadedCities(apolloClient)).toEqual(Array(5).fill('Reloaded'));
  });

  it('should reload again when more records load during the request', async () => {
    const { apolloClient, requestedLimits } = buildApolloClient({
      onRequest: (requestingApolloClient) => {
        if (requestedLimits.length === 1) {
          writeLoadedPeople({
            apolloClient: requestingApolloClient,
            recordCount: 4,
          });
        }
      },
    });

    writeLoadedPeople({ apolloClient: apolloClient, recordCount: 2 });

    await reloadLoadedFindManyRecords({
      apolloClient,
      findManyRecordsQuery: FIND_MANY_PEOPLE_QUERY,
      findManyRecordsVariables: FIND_MANY_PEOPLE_VARIABLES,
      objectNamePlural: 'people',
    });

    expect(requestedLimits).toEqual([2, 4]);
    expect(readLoadedCities(apolloClient)).toEqual(Array(4).fill('Reloaded'));
  });
});
