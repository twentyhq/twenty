import { useAggregateRecordsForRecordTableFooter } from '@/object-record/record-table/record-table-footer/hooks/useAggregateRecordsForRecordTableFooter';
import { viewFieldAggregateOperationState } from '@/object-record/record-table/record-table-footer/states/viewFieldAggregateOperationState';
import { generateAggregateQuery } from '@/object-record/utils/generateAggregateQuery';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { InMemoryCache } from '@apollo/client';
import { act, renderHook } from '@testing-library/react';
import { AggregateOperations } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');
const mockTableContext = {
  objectMetadataItem: company,
  visibleRecordFields: ['name', 'employees', 'createdAt'].map((fieldName) => ({
    id: fieldName,
    fieldMetadataItemId: getMockFieldMetadataItemOrThrow({
      objectMetadataItem: company,
      fieldName,
    }).id,
  })),
};

jest.mock('@/object-record/record-table/contexts/RecordTableContext', () => ({
  useRecordTableContextOrThrow: () => mockTableContext,
}));

const operation = (viewFieldId: string) =>
  viewFieldAggregateOperationState.atomFamily({ viewFieldId });

it('keeps cached zero and null values visible while a changed metric loads', () => {
  const cache = new InMemoryCache();
  const variables = { filter: {} };
  const query = (dateField: string) =>
    generateAggregateQuery({
      objectMetadataItem: company,
      recordGqlFields: {
        totalCount: true,
        sumEmployees: true,
        [dateField]: true,
      },
    });

  cache.writeQuery({
    query: query('maxCreatedAt'),
    variables,
    data: {
      companies: {
        __typename: 'CompanyConnection',
        totalCount: 0,
        sumEmployees: null,
        maxCreatedAt: null,
      },
    },
  });

  const wrapper = getJestMetadataAndApolloMocksWrapper({
    cache,
    apolloMocks: [
      { request: { query: query('minCreatedAt'), variables }, delay: Infinity },
    ],
    onInitializeJotaiStore: (store) => {
      store.set(operation('name'), AggregateOperations.COUNT);
      store.set(operation('employees'), AggregateOperations.SUM);
      store.set(operation('createdAt'), AggregateOperations.MAX);
    },
  });

  const { result } = renderHook(useAggregateRecordsForRecordTableFooter, {
    wrapper,
  });

  expect(result.current.getColumnAggregate('createdAt')?.isLoading).toBe(false);

  act(() => {
    jotaiStore.set(operation('createdAt'), AggregateOperations.MIN);
  });

  expect(result.current.getColumnAggregate('createdAt')?.isLoading).toBe(true);
  expect(result.current.getColumnAggregate('name')).toMatchObject({
    aggregateValue: '0',
    isLoading: false,
  });
  expect(result.current.getColumnAggregate('employees')).toMatchObject({
    aggregateValue: '-',
    isLoading: false,
  });
});
