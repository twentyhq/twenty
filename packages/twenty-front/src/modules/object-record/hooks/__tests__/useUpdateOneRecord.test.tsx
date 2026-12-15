import { act, renderHook } from '@testing-library/react';

import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { getRecordFromCache } from '@/object-record/cache/utils/getRecordFromCache';
import {
  query,
  responseData,
  variables,
} from '@/object-record/hooks/__mocks__/useUpdateOneRecord';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useUpdateOneRecord } from '@/object-record/hooks/useUpdateOneRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const person = { id: '36abbb63-34ed-4a16-89f5-f549ac55d0f9' };
const updateInput = {
  name: {
    firstName: 'John',
    lastName: 'Doe',
  },
};
const updatePerson = {
  ...person,
  ...responseData,
  ...updateInput,
};

const mocks = [
  {
    request: {
      query,
      variables,
    },
    result: jest.fn(() => ({
      data: {
        updatePerson,
      },
    })),
  },
];

jest.mock('@/object-record/hooks/useRefetchAggregateQueries');
const mockUpsertRecordsInStore = jest.fn();
jest.mock('@/object-record/record-store/hooks/useUpsertRecordsInStore', () => ({
  useUpsertRecordsInStore: () => ({
    upsertRecordsInStore: mockUpsertRecordsInStore,
  }),
}));
jest.mock('@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent');
jest.mock('@/object-record/cache/utils/getRecordFromCache', () => ({
  getRecordFromCache: jest.fn(() => null),
}));
jest.mock('@/object-record/cache/utils/updateRecordFromCache');
jest.mock(
  '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect',
);

const mockRefetchAggregateQueries = jest.fn();
(useRefetchAggregateQueries as jest.Mock).mockReturnValue({
  refetchAggregateQueries: mockRefetchAggregateQueries,
});

const Wrapper = getJestMetadataAndApolloMocksWrapper({
  apolloMocks: mocks,
});

const idToUpdate = '36abbb63-34ed-4a16-89f5-f549ac55d0f9';

describe('useUpdateOneRecord', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it('works as expected', async () => {
    const { result } = renderHook(() => useUpdateOneRecord(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      const res = await result.current.updateOneRecord({
        objectNameSingular: 'person',
        idToUpdate,
        updateOneRecordInput: updateInput,
      });
      expect(res).toBeDefined();
      expect(res).toHaveProperty('id', person.id);
      expect(res).toHaveProperty('name', updateInput.name);
    });

    expect(mocks[0].result).toHaveBeenCalled();
    expect(mockRefetchAggregateQueries).toHaveBeenCalledTimes(1);
  });

  it('announces the restored values when the server rejects the update', async () => {
    const cachedName = { firstName: 'Jane', lastName: 'Smith' };

    jest.mocked(getRecordFromCache).mockReturnValueOnce({
      id: idToUpdate,
      __typename: 'Person',
      name: cachedName,
    });

    const { result } = renderHook(() => useUpdateOneRecord(), {
      wrapper: getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [
          { request: { query, variables }, error: new Error('Rejected') },
        ],
      }),
    });

    await act(async () => {
      await expect(
        result.current.updateOneRecord({
          objectNameSingular: 'person',
          idToUpdate,
          updateOneRecordInput: updateInput,
        }),
      ).rejects.toThrow('Rejected');
    });

    expect(dispatchObjectRecordOperationBrowserEvent).toHaveBeenCalledTimes(1);
    expect(dispatchObjectRecordOperationBrowserEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: {
          type: 'update-one',
          result: {
            updateInput: {
              recordId: idToUpdate,
              updatedFields: [{ name: cachedName }],
            },
          },
        },
      }),
    );
  });

  describe('when a newer update of the same record is sent before an older one settles', () => {
    const newerInput = { name: { firstName: 'Jane', lastName: 'Doe' } };
    const newerMock = {
      request: { query, variables: { ...variables, input: newerInput } },
      result: { data: { updatePerson: { ...updatePerson, ...newerInput } } },
    };

    it('ignores the late reply of the older update', async () => {
      const { result } = renderHook(() => useUpdateOneRecord(), {
        wrapper: getJestMetadataAndApolloMocksWrapper({
          apolloMocks: [{ ...mocks[0], delay: 50 }, newerMock],
        }),
      });

      await act(async () => {
        await Promise.all([
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: updateInput,
          }),
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: newerInput,
          }),
        ]);
      });

      expect(mockUpsertRecordsInStore).toHaveBeenCalledWith({
        partialRecords: [expect.objectContaining({ name: newerInput.name })],
      });
      expect(mockUpsertRecordsInStore).not.toHaveBeenCalledWith({
        partialRecords: [expect.objectContaining({ name: updateInput.name })],
      });
      expect(
        dispatchObjectRecordOperationBrowserEvent,
      ).not.toHaveBeenCalledWith(
        expect.objectContaining({
          operation: expect.objectContaining({
            result: expect.objectContaining({
              updateInput: expect.objectContaining({
                updatedFields: [{ name: updateInput.name }],
              }),
            }),
          }),
        }),
      );
    });

    it('keeps the late reply of the older update when the newer one changes another field', async () => {
      const otherFieldInput = { city: 'Paris' };
      const otherFieldMock = {
        request: { query, variables: { ...variables, input: otherFieldInput } },
        result: {
          data: { updatePerson: { ...updatePerson, ...otherFieldInput } },
        },
      };

      const { result } = renderHook(() => useUpdateOneRecord(), {
        wrapper: getJestMetadataAndApolloMocksWrapper({
          apolloMocks: [{ ...mocks[0], delay: 50 }, otherFieldMock],
        }),
      });

      await act(async () => {
        await Promise.all([
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: updateInput,
          }),
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: otherFieldInput,
          }),
        ]);
      });

      const [{ partialRecords }] = mockUpsertRecordsInStore.mock.lastCall;

      expect(partialRecords[0].name).toEqual(updateInput.name);
      expect(partialRecords[0]).not.toHaveProperty('city');
    });

    it('does not roll back the newer value when the older update fails', async () => {
      jest.mocked(getRecordFromCache).mockReturnValue({
        id: idToUpdate,
        __typename: 'Person',
        name: { firstName: 'Jane', lastName: 'Smith' },
      });

      const { result } = renderHook(() => useUpdateOneRecord(), {
        wrapper: getJestMetadataAndApolloMocksWrapper({
          apolloMocks: [
            {
              request: { query, variables },
              error: new Error('Offline'),
              delay: 50,
            },
            newerMock,
          ],
        }),
      });

      await act(async () => {
        await Promise.allSettled([
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: updateInput,
          }),
          result.current.updateOneRecord({
            objectNameSingular: 'person',
            idToUpdate,
            updateOneRecordInput: newerInput,
          }),
        ]);
      });

      expect(mockUpsertRecordsInStore).not.toHaveBeenCalledWith({
        partialRecords: [
          expect.objectContaining({
            name: { firstName: 'Jane', lastName: 'Smith' },
          }),
        ],
      });

      jest.mocked(getRecordFromCache).mockReturnValue(null);
    });
  });
});
