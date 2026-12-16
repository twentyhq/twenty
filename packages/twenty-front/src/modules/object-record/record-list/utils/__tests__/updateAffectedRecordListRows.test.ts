import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client';
import { of } from 'rxjs';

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

const listFilter = { company: { name: { eq: 'Acme' } } };
const listQueryVariables = {
  filter: listFilter,
  limit: 2,
  orderBy: [{ position: 'AscNullsFirst' }],
};

const buildPeopleConnection = ({
  positions,
  hasNextPage,
}: {
  positions: number[];
  hasNextPage: boolean;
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
      startCursor: String(positions[0]),
      endCursor: String(positions.at(-1)),
      hasNextPage,
    },
  },
});

describe('updateAffectedRecordListRows', () => {
  it('swaps affected rows for their matches in sort order, up to the last loaded row', async () => {
    const requestedVariables: ApolloLink.Operation['variables'][] = [];
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink((operation) => {
        requestedVariables.push(operation.variables);

        return of({
          data: buildPeopleConnection({
            positions: [1, 6, 7],
            hasNextPage: false,
          }),
        });
      }),
    });

    client.writeQuery({
      query,
      variables: listQueryVariables,
      data: buildPeopleConnection({
        positions: [2, 3, 4, 6],
        hasNextPage: true,
      }),
    });

    await updateAffectedRecordListRows({
      client,
      observableQuery: { query, variables: listQueryVariables },
      objectMetadataItem,
      objectMetadataItems,
      affectedIdsByColumn: new Map([
        ['companyId', new Set(['odd'])],
        ['id', new Set(['6'])],
      ]),
    });

    expect(requestedVariables).toEqual([
      expect.objectContaining({
        filter: {
          and: [
            listFilter,
            { or: [{ companyId: { in: ['odd'] } }, { id: { in: ['6'] } }] },
          ],
        },
        limit: 4,
      }),
    ]);

    const cachedPeople = client.readQuery<RecordGqlOperationFindManyResult>({
      query,
      variables: listQueryVariables,
    })?.people;

    expect(cachedPeople?.edges.map(({ node }) => node.id)).toEqual([
      '1',
      '2',
      '4',
      '6',
    ]);
    expect(cachedPeople?.pageInfo).toMatchObject({
      startCursor: '1',
      endCursor: '6',
    });
  });
});
