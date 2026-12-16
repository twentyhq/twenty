import { type Reference } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';

type ReadFieldFunction = FieldFunctionOptions['readField'];
type ToReferenceFunction = FieldFunctionOptions['toReference'];

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';

import { processGroupByConnectionWithRecords } from '@/apollo/optimistic-effect/group-by/utils/processGroupByConnectionWithRecords';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('processGroupByConnectionWithRecords', () => {
  const mockObjectMetadataItem: EnrichedObjectMetadataItem = {
    nameSingular: 'person',
    namePlural: 'people',
  } as EnrichedObjectMetadataItem;

  const mockRecord: RecordGqlNode = {
    __typename: 'Person',
    id: '123',
    name: 'John',
    deletedAt: null,
  };

  const mockReference: Reference = {
    __ref: 'Person:123',
  };

  const mockReadField: ReadFieldFunction = jest.fn(
    (fieldName: any, from?: any): any => {
      if (fieldName === 'id' && from === mockReference) {
        return '123';
      }
      return undefined;
    },
  );

  const mockToReference: ToReferenceFunction = jest.fn(() => mockReference);

  it('should return cached data when no records match', () => {
    const cachedEdges: RecordGqlRefEdge[] = [];
    const cachedPageInfo = {
      hasNextPage: false,
      hasPreviousPage: false,
    };

    const result = processGroupByConnectionWithRecords({
      cachedEdges,
      cachedPageInfo,
      records: [],
      operation: 'create',
      queryFilter: {},
      shouldMatchRootQueryFilter: false,
      groupByDimensionValues: [],
      groupByConfig: undefined,
      objectMetadataItem: mockObjectMetadataItem,
      objectMetadataItems: [mockObjectMetadataItem],
      readField: mockReadField,
      toReference: mockToReference,
    });

    expect(result.nextEdges).toEqual([]);
    expect(result.totalCountDelta).toBe(0);
  });

  it('should handle create operation', () => {
    const cachedEdges: RecordGqlRefEdge[] = [];
    const cachedPageInfo = {
      hasNextPage: false,
      hasPreviousPage: false,
    };

    const result = processGroupByConnectionWithRecords({
      cachedEdges,
      cachedPageInfo,
      records: [mockRecord],
      operation: 'create',
      queryFilter: {},
      shouldMatchRootQueryFilter: false,
      groupByDimensionValues: [],
      groupByConfig: undefined,
      objectMetadataItem: mockObjectMetadataItem,
      objectMetadataItems: [mockObjectMetadataItem],
      readField: mockReadField,
      toReference: mockToReference,
    });

    expect(result.totalCountDelta).toBe(1);
    expect(result.nextEdges.length).toBe(1);
  });

  it('should handle delete operation', () => {
    const mockEdge: RecordGqlRefEdge = {
      __typename: 'PersonEdge',
      node: mockReference,
      cursor: 'cursor123',
    };

    const cachedEdges: RecordGqlRefEdge[] = [mockEdge];
    const cachedPageInfo = {
      hasNextPage: false,
      hasPreviousPage: false,
    };

    const result = processGroupByConnectionWithRecords({
      cachedEdges,
      cachedPageInfo,
      records: [mockRecord],
      operation: 'delete',
      queryFilter: {},
      shouldMatchRootQueryFilter: false,
      groupByDimensionValues: [],
      groupByConfig: undefined,
      objectMetadataItem: mockObjectMetadataItem,
      objectMetadataItems: [mockObjectMetadataItem],
      readField: mockReadField,
      toReference: mockToReference,
    });

    expect(result.totalCountDelta).toBe(-1);
    expect(result.nextEdges.length).toBe(0);
  });

  it('preserves group membership when updates omit the filtered relation', () => {
    const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
    const personObjectMetadataItem = objectMetadataItems.find(
      ({ nameSingular }) => nameSingular === 'person',
    )!;

    const mockEdge: RecordGqlRefEdge = {
      __typename: 'PersonEdge',
      node: mockReference,
      cursor: 'cursor123',
    };

    const result = processGroupByConnectionWithRecords({
      cachedEdges: [mockEdge],
      cachedPageInfo: { hasNextPage: false, hasPreviousPage: false },
      records: [
        { __typename: 'Person', id: '123', jobTitle: 'CTO' },
        { __typename: 'Person', id: '456', jobTitle: 'CTO' },
      ],
      operation: 'update',
      queryFilter: {
        pointOfContactForOpportunities: {
          id: { eq: '20202020-83f4-4c4f-95c1-b7be9f2d36d1' },
        },
      },
      shouldMatchRootQueryFilter: true,
      groupByDimensionValues: [],
      groupByConfig: undefined,
      objectMetadataItem: personObjectMetadataItem,
      objectMetadataItems,
      readField: mockReadField,
      toReference: mockToReference,
    });

    expect(result.totalCountDelta).toBe(0);
    expect(result.nextEdges).toEqual([mockEdge]);
  });
});
