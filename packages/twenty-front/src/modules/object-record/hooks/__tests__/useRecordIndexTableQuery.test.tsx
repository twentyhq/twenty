import { act, renderHook, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';

import { getRecordFromRecordNode } from '@/object-record/cache/utils/getRecordFromRecordNode';
import { generateGroupByAggregateQuery } from '@/object-record/record-aggregate/utils/generateGroupByAggregateQuery';
import { RecordGroupCount } from '@/object-record/record-group/components/RecordGroupCount';
import { RecordGroupContext } from '@/object-record/record-group/states/context/RecordGroupContext';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { RecordIndexGroupAggregateQueryEffect } from '@/object-record/record-index/components/RecordIndexGroupAggregateQueryEffect';
import { useRecordIndexTableQuery } from '@/object-record/record-index/hooks/useRecordIndexTableQuery';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { recordIndexGroupLoadLimitComponentState } from '@/object-record/record-index/states/recordIndexGroupLoadLimitComponentState';
import { type MockedResponse } from '@apollo/client/testing';
import gql from 'graphql-tag';
import { QUERY_DEFAULT_LIMIT_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { AggregateOperations } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { JestRecordIndexContextProviderWrapper } from '~/testing/jest/JestRecordIndexContextProviderWrapper';
import { mockedPersonRecords } from '~/testing/mock-data/generated/data/people/mock-people-data';
import { generateMockRecordConnection } from '~/testing/utils/generateMockRecordConnection';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const objectNameSingular = 'person';
const mockPersonObjectMetadataItem = getMockObjectMetadataItemOrThrow('person');

const flatPersonRecords = mockedPersonRecords.map((record) =>
  getRecordFromRecordNode({ recordNode: record }),
);

const cityField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: mockPersonObjectMetadataItem,
  fieldName: 'city',
});

const getPeopleMock = (
  grouped: boolean,
  lastCursor?: string,
): MockedResponse => {
  const isSecondPage = isDefined(lastCursor);
  const cursor = isSecondPage ? 'second' : 'first';
  const connection = generateMockRecordConnection({
    objectNameSingular,
    records: [{ ...flatPersonRecords[isSecondPage ? 1 : 0], city: 'Paris' }],
  });

  return {
    request: {
      query: gql`
        query FindManyPeople(
          $filter: PersonFilterInput
          $orderBy: [PersonOrderByInput]
          $lastCursor: String
          $limit: Int
          $offset: Int
        ) {
          people(
            filter: $filter
            orderBy: $orderBy
            first: $limit
            after: $lastCursor
            offset: $offset
          ) {
            edges {
              node {
                __typename
                avatarFile {
                  fileId
                  label
                  extension
                  url
                }
                ${grouped ? 'city' : ''}
                createdAt
                deletedAt
                id
                name {
                  firstName
                  lastName
                }
                position
                updatedAt
              }
              cursor
            }
            pageInfo {
              hasNextPage
              hasPreviousPage
              startCursor
              endCursor
            }
          }
        }
      `,
      variables: {
        filter: grouped ? { city: { eq: 'Paris' } } : {},
        orderBy: [{ position: 'AscNullsFirst' }],
        limit: grouped ? 1 : QUERY_DEFAULT_LIMIT_RECORDS,
        lastCursor,
      },
    },
    result: {
      data: {
        people: {
          __typename: connection.__typename,
          edges: [{ ...connection.edges[0], cursor }],
          pageInfo: {
            hasNextPage: !isSecondPage,
            hasPreviousPage: isSecondPage,
            startCursor: cursor,
            endCursor: cursor,
          },
        },
      },
    },
  };
};

const groupCountMock: MockedResponse = {
  request: {
    query: generateGroupByAggregateQuery({
      objectMetadataItem: mockPersonObjectMetadataItem,
      aggregateOperationGqlFields: ['totalCount'],
    }),
    variables: {
      filter: { city: { in: ['Paris'] } },
      groupBy: { city: true },
      limit: 1,
    },
  },
  result: {
    data: {
      peopleGroupBy: [{ groupByDimensionValues: ['Paris'], totalCount: 2 }],
    },
  },
};

const getWrapper = ({ grouped }: { grouped: boolean }) => {
  const HookMockWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [
      getPeopleMock(grouped),
      getPeopleMock(grouped, 'first'),
      ...(grouped ? [groupCountMock] : []),
    ],
    onInitializeJotaiStore: (store) => {
      if (!grouped) {
        return;
      }

      const view = { instanceId: 'instanceId' };
      store.set(recordGroupIdsComponentState.atomFamily(view), ['paris']);
      store.set(
        recordIndexGroupFieldMetadataItemComponentState.atomFamily(view),
        cityField,
      );
      store.set(recordIndexGroupLoadLimitComponentState.atomFamily(view), 1);
      store.set(recordGroupDefinitionFamilyState.atomFamily('paris'), {
        id: 'paris',
        type: RecordGroupDefinitionType.Value,
        title: 'Paris',
        value: 'Paris',
        color: 'blue',
        position: 0,
        isVisible: true,
      });
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <HookMockWrapper>
      <JestRecordIndexContextProviderWrapper
        objectMetadataItem={mockPersonObjectMetadataItem}
      >
        {grouped ? (
          <RecordGroupContext.Provider value={{ recordGroupId: 'paris' }}>
            <RecordIndexGroupAggregateQueryEffect
              recordIndexGroupFieldMetadataItem={cityField}
              recordIndexGroupAggregateFieldMetadataItem={cityField}
              recordIndexGroupAggregateOperation={AggregateOperations.COUNT}
            />
            <RecordGroupCount recordGroupId="paris" />
            {children}
          </RecordGroupContext.Provider>
        ) : (
          children
        )}
      </JestRecordIndexContextProviderWrapper>
    </HookMockWrapper>
  );
};

describe('useRecordIndexTableQuery', () => {
  it.each([false, true])(
    'paginates without totalCount (grouped: %s)',
    async (grouped) => {
      const { result } = renderHook(
        () => useRecordIndexTableQuery({ objectNameSingular }),
        { wrapper: getWrapper({ grouped }) },
      );

      await waitFor(() => expect(result.current.hasNextPage).toBe(true));
      expect(result.current.records).toHaveLength(1);
      if (grouped) {
        expect(await screen.findByText('2')).toBeInTheDocument();
      }

      await act(async () => {
        await result.current.fetchMoreRecords();
      });

      await waitFor(() => expect(result.current.hasNextPage).toBe(false));
      expect(result.current.records.map(({ id }) => id)).toEqual(
        flatPersonRecords.slice(0, 2).map(({ id }) => id),
      );
      if (grouped) {
        expect(screen.getByText('2')).toBeInTheDocument();
      }
    },
  );
});
