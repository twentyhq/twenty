import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';

const buildEdge = (id: string) => ({
  __typename: 'PersonEdge',
  cursor: id,
  node: { __typename: 'Person', id },
});

const firstPage = {
  edges: Array.from({ length: QUERY_MAX_RECORDS }, (_, index) =>
    buildEdge(String(index)),
  ),
  pageInfo: { startCursor: '0', endCursor: 'next', hasNextPage: true },
};

describe('fetchRecordConnectionInChunks', () => {
  it('follows the cursor and keeps a record once if it moves between pages', async () => {
    const connection = await fetchRecordConnectionInChunks({
      recordCount: QUERY_MAX_RECORDS + 3,
      fetchChunk: async ({ limit, lastCursor }) => {
        if (lastCursor === 'next') {
          expect(limit).toBe(3);

          return {
            edges: [buildEdge('1'), buildEdge('last')],
            pageInfo: { endCursor: 'last', hasNextPage: false },
          };
        }

        expect(limit).toBe(QUERY_MAX_RECORDS);

        return firstPage;
      },
    });

    expect(connection?.edges).toEqual([...firstPage.edges, buildEdge('last')]);
    expect(connection?.pageInfo).toMatchObject({
      startCursor: '0',
      endCursor: 'last',
      hasNextPage: false,
    });
  });

  it('reports a stalled cursor instead of retrying the same page', async () => {
    await expect(
      fetchRecordConnectionInChunks({
        recordCount: QUERY_MAX_RECORDS + 1,
        lastCursor: 'next',
        fetchChunk: async () => firstPage,
      }),
    ).rejects.toThrow('Record pagination did not advance');
  });

  it.each([undefined, { edges: [] }])(
    'discards partial results when a later page is incomplete (%p)',
    async (incompletePage) => {
      const connection = await fetchRecordConnectionInChunks({
        recordCount: QUERY_MAX_RECORDS + 1,
        fetchChunk: async ({ lastCursor }) =>
          lastCursor === 'next' ? incompletePage : firstPage,
      });

      expect(connection).toBeUndefined();
    },
  );
});
