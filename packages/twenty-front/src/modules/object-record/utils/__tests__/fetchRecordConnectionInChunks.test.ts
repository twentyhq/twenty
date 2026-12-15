import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';

const buildPeopleConnectionChunkFetcher = (peopleCount: number) => {
  const edges = Array.from({ length: peopleCount }, (_, index) => ({
    __typename: 'PersonEdge',
    node: { __typename: 'Person', id: `person-${index}` },
    cursor: `cursor-${index}`,
  }));

  return jest.fn(
    async ({ limit, lastCursor }: { limit: number; lastCursor?: string }) => {
      const firstEdgeIndex =
        edges.findIndex(({ cursor }) => cursor === lastCursor) + 1;
      const chunkEdges = edges.slice(firstEdgeIndex, firstEdgeIndex + limit);

      return {
        edges: chunkEdges,
        pageInfo: {
          startCursor: chunkEdges[0]?.cursor,
          endCursor: chunkEdges.at(-1)?.cursor,
          hasNextPage: firstEdgeIndex + chunkEdges.length < edges.length,
          hasPreviousPage: firstEdgeIndex > 0,
        },
        totalCount: edges.length,
      };
    },
  );
};

describe('fetchRecordConnectionInChunks', () => {
  it('fetches more records than the server allows per request by following the cursor', async () => {
    const fetchRecordConnectionChunk = buildPeopleConnectionChunkFetcher(400);

    const recordConnection = await fetchRecordConnectionInChunks({
      fetchRecordConnectionChunk,
      recordCount: QUERY_MAX_RECORDS + 50,
    });

    expect(recordConnection?.edges.map(({ node }) => node.id)).toEqual(
      Array.from(
        { length: QUERY_MAX_RECORDS + 50 },
        (_, index) => `person-${index}`,
      ),
    );
    expect(recordConnection?.pageInfo).toEqual({
      startCursor: 'cursor-0',
      endCursor: `cursor-${QUERY_MAX_RECORDS + 49}`,
      hasNextPage: true,
      hasPreviousPage: false,
    });
    expect(fetchRecordConnectionChunk.mock.calls).toEqual([
      [{ limit: QUERY_MAX_RECORDS }],
      [{ limit: 50, lastCursor: `cursor-${QUERY_MAX_RECORDS - 1}` }],
    ]);
  });

  it('stops when the server has fewer records than requested', async () => {
    const fetchRecordConnectionChunk = buildPeopleConnectionChunkFetcher(70);

    const recordConnection = await fetchRecordConnectionInChunks({
      fetchRecordConnectionChunk,
      recordCount: 120,
    });

    expect(recordConnection?.edges).toHaveLength(70);
    expect(fetchRecordConnectionChunk).toHaveBeenCalledTimes(1);
  });

  it('keeps a record once when it moves into a later chunk between requests', async () => {
    const fetchPeopleConnectionChunk = buildPeopleConnectionChunkFetcher(400);

    const recordConnection = await fetchRecordConnectionInChunks({
      fetchRecordConnectionChunk: async (chunk) => {
        const peopleConnection = await fetchPeopleConnectionChunk(chunk);

        return isDefined(chunk.lastCursor)
          ? {
              ...peopleConnection,
              edges: [
                {
                  __typename: 'PersonEdge',
                  node: { __typename: 'Person', id: 'person-10' },
                  cursor: 'cursor-person-10-renamed',
                },
                ...peopleConnection.edges,
              ],
            }
          : peopleConnection;
      },
      recordCount: QUERY_MAX_RECORDS + 50,
    });

    expect(
      recordConnection?.edges.filter(({ node }) => node.id === 'person-10'),
    ).toHaveLength(1);
  });

  it('returns nothing rather than a truncated connection when a chunk is missing', async () => {
    const fetchPeopleConnectionChunk = buildPeopleConnectionChunkFetcher(400);

    const recordConnection = await fetchRecordConnectionInChunks({
      fetchRecordConnectionChunk: async (chunk) =>
        isDefined(chunk.lastCursor)
          ? undefined
          : fetchPeopleConnectionChunk(chunk),
      recordCount: QUERY_MAX_RECORDS + 50,
    });

    expect(recordConnection).toBeUndefined();
  });
});
