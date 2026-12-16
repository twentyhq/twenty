import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client';

import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { updateAffectedRecordListRows } from '@/object-record/record-list/utils/updateAffectedRecordListRows';
import { generateFindManyRecordsQuery } from '@/object-record/utils/generateFindManyRecordsQuery';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

const objectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
const { query } = generateFindManyRecordsQuery({
  objectMetadataItem,
  objectMetadataItems,
  objectPermissionsByObjectMetadataId: {},
  recordGqlFields: { id: true, position: true, companyId: true },
  shouldIncludeTotalCount: false,
});

const filter = { company: { name: { eq: 'Acme' } } };
const variables = {
  filter,
  limit: 2,
  orderBy: [{ position: 'AscNullsFirst' }],
};

const connection = ({
  positions,
  hasNextPage = false,
}: {
  positions: number[];
  hasNextPage?: boolean;
}) => ({
  people: {
    edges: positions.map((position) => ({
      __typename: 'PersonEdge',
      cursor: String(position),
      node: {
        __typename: 'Person',
        id: String(position),
        position,
        companyId: position % 2 === 0 ? 'even' : 'odd',
      },
    })),
    pageInfo: {
      hasPreviousPage: false,
      startCursor: positions[0]?.toString() ?? null,
      endCursor: positions.at(-1)?.toString() ?? null,
      hasNextPage,
    },
  },
});

const updateLoadedRows = async ({
  idsByColumn,
  serverPositions,
  serverHasNextPage,
}: {
  idsByColumn: Map<string, Set<string>>;
  serverPositions: number[];
  serverHasNextPage?: boolean;
}) => {
  const requestedVariables: ApolloLink.Operation['variables'][] = [];
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          requestedVariables.push(operation.variables);
          observer.next({
            data: connection({
              positions: serverPositions,
              hasNextPage: serverHasNextPage,
            }),
          });
          observer.complete();
        }),
    ),
  });

  client.writeQuery({
    query,
    variables,
    data: connection({ positions: [2, 3, 4, 6], hasNextPage: true }),
  });
  const observableQuery = client.watchQuery<RecordGqlOperationFindManyResult>({
    query,
    variables,
  });
  const subscription = observableQuery.subscribe({});

  try {
    await updateAffectedRecordListRows({
      client,
      observableQuery,
      objectMetadataItem,
      objectMetadataItems,
      idsByColumn,
    });

    const people = client.readQuery<RecordGqlOperationFindManyResult>({
      query,
      variables,
    })?.people;

    return {
      requestedVariables,
      rowIds: people?.edges.map(({ node }) => node.id),
      pageInfo: people?.pageInfo,
    };
  } finally {
    subscription.unsubscribe();
    client.stop();
  }
};

describe('updateAffectedRecordListRows', () => {
  it('replaces affected rows with the matching ones in sort order, within the loaded range', async () => {
    const { requestedVariables, rowIds, pageInfo } = await updateLoadedRows({
      idsByColumn: new Map([['companyId', new Set(['odd'])]]),
      serverPositions: [1, 7],
    });

    expect(requestedVariables).toEqual([
      expect.objectContaining({
        filter: { and: [filter, { or: [{ companyId: { in: ['odd'] } }] }] },
      }),
    ]);
    expect(rowIds).toEqual(['1', '2', '4', '6']);
    expect(pageInfo).toMatchObject({ startCursor: '1', endCursor: '6' });
  });

  it('keeps the last loaded row when it still matches', async () => {
    const { rowIds } = await updateLoadedRows({
      idsByColumn: new Map([['id', new Set(['6'])]]),
      serverPositions: [6],
    });

    expect(rowIds).toEqual(['2', '3', '4', '6']);
  });

  it('leaves the list untouched when a membership page does not advance', async () => {
    const { rowIds } = await updateLoadedRows({
      idsByColumn: new Map([['companyId', new Set(['odd'])]]),
      serverPositions: [],
      serverHasNextPage: true,
    });

    expect(rowIds).toEqual(['2', '3', '4', '6']);
  });
});
