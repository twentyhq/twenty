import { renderHook } from '@testing-library/react';

import { getRecordFromCache } from '@/object-record/cache/utils/getRecordFromCache';
import {
  personIds,
  query,
  responseData,
  updateInput,
  variables,
} from '@/object-record/hooks/__mocks__/useUpdateManyRecords';
import { useUpdateManyRecords } from '@/object-record/hooks/useUpdateManyRecords';
import { InMemoryCache } from '@apollo/client';
import { type MockedResponse } from '@apollo/client/testing';
import { act } from 'react';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const getDefaultMocks = (
  overrides?: Partial<MockedResponse>,
): MockedResponse[] => [
  {
    request: {
      query,
      variables,
    },
    result: jest.fn(() => ({
      data: {
        updatePeople: responseData,
      },
    })),
    ...overrides,
  },
];

const objectMetadataItem = getMockObjectMetadataItemOrThrow('person');
const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();

describe('useUpdateManyRecords', () => {
  let cache: InMemoryCache;

  const assertCachedRecordsIsNull = (recordIds: string[]) =>
    recordIds.forEach((recordId) =>
      expect(
        getRecordFromCache({
          cache,
          objectMetadataItem,
          objectMetadataItems,
          recordId,
          objectPermissionsByObjectMetadataId: {},
        }),
      ).toBeNull(),
    );

  beforeEach(() => {
    jest.clearAllMocks();
    cache = new InMemoryCache();
  });

  it('should update many records without writing them to the cache', async () => {
    const apolloMocks = getDefaultMocks();
    const { result } = renderHook(
      () => useUpdateManyRecords({ objectNameSingular: 'person' }),
      {
        wrapper: getJestMetadataAndApolloMocksWrapper({
          apolloMocks,
          cache,
        }),
      },
    );

    await act(async () => {
      const res = await result.current.updateManyRecords({
        recordIdsToUpdate: personIds,
        updateOneRecordInput: updateInput,
      });
      expect(res).toEqual(responseData);
      assertCachedRecordsIsNull(personIds);
    });

    expect(apolloMocks[0].result).toHaveBeenCalled();
  });
});
