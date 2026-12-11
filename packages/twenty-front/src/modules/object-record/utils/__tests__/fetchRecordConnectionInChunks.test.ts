import { type ApolloClient } from '@apollo/client';
import gql from 'graphql-tag';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';

const FIND_MANY_PEOPLE_QUERY = gql`
  query FindManyPeople($lastCursor: String, $limit: Int) {
    people(first: $limit, after: $lastCursor) {
      edges {
        cursor
      }
    }
  }
`;

const buildApolloClientServingPeople = (peopleCount: number) => {
  const edges = Array.from({ length: peopleCount }, (_, index) => ({
    __typename: 'PersonEdge',
    node: { __typename: 'Person', id: `person-${index}` },
    cursor: `cursor-${index}`,
  }));

  const query = jest.fn(
    async ({
      variables,
    }: {
      variables: { limit: number; lastCursor?: string };
    }) => {
      const firstEdgeIndex =
        edges.findIndex(({ cursor }) => cursor === variables.lastCursor) + 1;
      const pageEdges = edges.slice(
        firstEdgeIndex,
        firstEdgeIndex + variables.limit,
      );

      return {
        data: {
          people: {
            edges: pageEdges,
            pageInfo: {
              endCursor: pageEdges.at(-1)?.cursor,
              hasNextPage: firstEdgeIndex + pageEdges.length < edges.length,
            },
            totalCount: edges.length,
          },
        },
      };
    },
  );

  return { apolloClient: { query } as unknown as ApolloClient, query };
};

const fetchPeopleConnection = ({
  apolloClient,
  recordCount,
}: {
  apolloClient: ApolloClient;
  recordCount: number;
}) =>
  fetchRecordConnectionInChunks({
    apolloClient,
    query: FIND_MANY_PEOPLE_QUERY,
    variables: { limit: 60 },
    objectMetadataNamePlural: 'people',
    recordCount,
  });

describe('fetchRecordConnectionInChunks', () => {
  it('fetches more records than the server allows per request by following the cursor', async () => {
    const { apolloClient, query } = buildApolloClientServingPeople(400);

    const recordConnection = await fetchPeopleConnection({
      apolloClient,
      recordCount: QUERY_MAX_RECORDS + 50,
    });

    expect(recordConnection?.edges.map(({ node }) => node.id)).toEqual(
      Array.from(
        { length: QUERY_MAX_RECORDS + 50 },
        (_, index) => `person-${index}`,
      ),
    );
    expect(recordConnection?.pageInfo).toEqual({
      endCursor: `cursor-${QUERY_MAX_RECORDS + 49}`,
      hasNextPage: true,
    });
    expect(query.mock.calls.map(([{ variables }]) => variables)).toEqual([
      { limit: QUERY_MAX_RECORDS },
      { limit: 50, lastCursor: `cursor-${QUERY_MAX_RECORDS - 1}` },
    ]);
  });

  it('stops when the server has fewer records than requested', async () => {
    const { apolloClient, query } = buildApolloClientServingPeople(70);

    const recordConnection = await fetchPeopleConnection({
      apolloClient,
      recordCount: 120,
    });

    expect(recordConnection?.edges).toHaveLength(70);
    expect(recordConnection?.pageInfo?.hasNextPage).toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
