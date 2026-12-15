import { gql, InMemoryCache } from '@apollo/client';

import { sortCachedObjectEdges } from '@/apollo/optimistic-effect/utils/sortCachedObjectEdges';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import {
  FieldMetadataType,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';

const PRIORITY_OPTIONS = [
  { id: 'low', value: 'LOW', label: 'Low', color: 'gray', position: 3 },
  { id: 'urgent', value: 'URGENT', label: 'Urgent', color: 'red', position: 0 },
  {
    id: 'medium',
    value: 'MEDIUM',
    label: 'Medium',
    color: 'blue',
    position: 2,
  },
  { id: 'high', value: 'HIGH', label: 'High', color: 'orange', position: 1 },
];

const RECORD_OBJECT_METADATA_ITEM = {
  id: 'record-object-id',
  fields: [
    {
      name: 'priority',
      type: FieldMetadataType.SELECT,
      options: PRIORITY_OPTIONS,
    },
    {
      name: 'tags',
      type: FieldMetadataType.MULTI_SELECT,
      options: PRIORITY_OPTIONS,
    },
  ],
} as unknown as EnrichedObjectMetadataItem;

const RECORDS_QUERY = gql`
  query Records {
    records {
      edges {
        cursor
        node {
          id
          score
          rank
          priority
          tags
          name {
            firstName
            lastName
          }
          owner {
            id
            name {
              firstName
              lastName
            }
          }
        }
      }
    }
  }
`;

type TestRecord = {
  id: string;
  score?: number | null;
  rank?: number | null;
  priority?: string | null;
  tags?: string[] | null;
  name?: { firstName: string; lastName: string } | null;
  owner?: {
    id: string;
    name: { firstName: string; lastName: string } | null;
  } | null;
};

const sortRecords = (
  records: TestRecord[],
  orderBy: RecordGqlOperationOrderBy,
) => {
  const cache = new InMemoryCache();
  cache.writeQuery({
    query: RECORDS_QUERY,
    data: {
      records: {
        edges: records.map((record) => ({
          cursor: record.id,
          node: {
            __typename: 'Record',
            score: null,
            rank: null,
            priority: null,
            tags: null,
            name: null,
            owner: null,
            ...record,
            ...(record.owner && {
              owner: { __typename: 'Owner', ...record.owner },
            }),
          },
        })),
      },
    },
  });

  cache.modify<{ records: { edges: RecordGqlRefEdge[] } }>({
    fields: {
      records: (connection, { readField }) => {
        const sortedEdges = sortCachedObjectEdges({
          edges: [
            ...(readField<RecordGqlRefEdge[]>('edges', connection) ?? []),
          ],
          orderBy,
          readCacheField: readField,
          objectMetadataItem: RECORD_OBJECT_METADATA_ITEM,
          objectMetadataItems: [RECORD_OBJECT_METADATA_ITEM],
        });

        return { ...connection, edges: sortedEdges };
      },
    },
  });

  return cache
    .readQuery<{ records: { edges: { node: { id: string } }[] } }>({
      query: RECORDS_QUERY,
    })!
    .records.edges.map(({ node }) => node.id);
};

describe('sortCachedObjectEdges', () => {
  it('uses the second sort when the first values are equal', () => {
    expect(
      sortRecords(
        [
          { id: 'later', score: 10, rank: 2 },
          { id: 'first', score: 10, rank: 1 },
        ],
        [{ score: 'AscNullsLast' }, { rank: 'AscNullsLast' }],
      ),
    ).toEqual(['first', 'later']);
  });

  it('keeps earlier sorts ahead of later sorts with mixed directions', () => {
    expect(
      sortRecords(
        [
          { id: 'low', score: 1, rank: 0 },
          { id: 'last', score: 2, rank: 2 },
          { id: 'first', score: 2, rank: 1 },
        ],
        [{ score: 'DescNullsLast' }, { rank: 'AscNullsLast' }],
      ),
    ).toEqual(['first', 'last', 'low']);
  });

  it('applies null placement and descending order to the second field', () => {
    expect(
      sortRecords(
        [
          { id: 'one', score: 10, rank: 1 },
          { id: 'null', score: 10 },
          { id: 'two', score: 10, rank: 2 },
        ],
        [{ score: 'AscNullsLast' }, { rank: 'DescNullsFirst' }],
      ),
    ).toEqual(['null', 'two', 'one']);
  });

  it('reads composite fields through normalized relation references', () => {
    expect(
      sortRecords(
        [
          {
            id: 'bob',
            score: 10,
            owner: { id: 'owner-b', name: { firstName: 'Bob', lastName: 'A' } },
          },
          {
            id: 'alice',
            score: 10,
            owner: {
              id: 'owner-a',
              name: { firstName: 'Alice', lastName: 'Z' },
            },
          },
          { id: 'missing', score: 10 },
        ],
        [
          { score: 'AscNullsLast' },
          { owner: { name: { firstName: 'AscNullsLast' } } },
        ],
      ),
    ).toEqual(['alice', 'bob', 'missing']);
  });

  it('preserves input order when every sort criterion ties', () => {
    expect(
      sortRecords(
        [
          { id: 'b', score: 0, rank: 1 },
          { id: 'a', score: 0, rank: 1 },
        ],
        [{ score: 'AscNullsLast' }, { rank: 'AscNullsLast' }],
      ),
    ).toEqual(['b', 'a']);
  });

  it('orders select values by option position, not alphabetically', () => {
    expect(
      sortRecords(
        [
          { id: 'low', priority: 'LOW' },
          { id: 'high', priority: 'HIGH' },
          { id: 'urgent', priority: 'URGENT' },
          { id: 'medium', priority: 'MEDIUM' },
        ],
        [{ priority: 'AscNullsLast' }],
      ),
    ).toEqual(['urgent', 'high', 'medium', 'low']);
  });

  it('reverses option position order for descending select sorts', () => {
    expect(
      sortRecords(
        [
          { id: 'urgent', priority: 'URGENT' },
          { id: 'null' },
          { id: 'low', priority: 'LOW' },
        ],
        [{ priority: 'DescNullsFirst' }],
      ),
    ).toEqual(['null', 'low', 'urgent']);
  });

  it('orders multi-select values element by element by option position', () => {
    expect(
      sortRecords(
        [
          { id: 'low-urgent', tags: ['LOW', 'URGENT'] },
          { id: 'urgent-low', tags: ['URGENT', 'LOW'] },
          { id: 'urgent', tags: ['URGENT'] },
          { id: 'empty', tags: [] },
        ],
        [{ tags: 'AscNullsLast' }],
      ),
    ).toEqual(['empty', 'urgent', 'urgent-low', 'low-urgent']);
  });
});
