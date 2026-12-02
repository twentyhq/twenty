import { renderHook } from '@testing-library/react';

import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useRecordPositionInView } from '@/object-record/record-show/hooks/useRecordPositionInView';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

let mockIsLoading = false;

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    recordGqlFields,
  }: UseFindManyRecordsParams<ObjectRecord>) =>
    recordGqlFields?.deletedAt
      ? {
          records: mockIsLoading ? [] : [{ id: 'one' }],
          loading: mockIsLoading,
        }
      : { totalCount: mockIsLoading ? undefined : 2, loading: mockIsLoading },
}));

it('retains the rank for a refetch of the same record and clears it while another record loads', () => {
  mockIsLoading = false;
  const { result, rerender } = renderHook(
    (objectRecordId: string) =>
      useRecordPositionInView({
        objectNameSingular: 'company',
        objectRecordId,
      }),
    { initialProps: 'one', wrapper: getJestMetadataAndApolloMocksWrapper({}) },
  );

  expect(result.current).toEqual({ rankInView: 2, totalCount: 5 });
  mockIsLoading = true;
  rerender('one');
  expect(result.current).toEqual({ rankInView: 2, totalCount: 5 });
  rerender('two');
  expect(result.current).toEqual({ rankInView: -1, totalCount: 0 });
});
