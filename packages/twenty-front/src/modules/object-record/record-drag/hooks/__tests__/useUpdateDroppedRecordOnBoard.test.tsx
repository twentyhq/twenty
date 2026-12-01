import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ContextType, type ReactNode } from 'react';

import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { useUpdateDroppedRecordOnBoard } from '@/object-record/record-drag/hooks/useUpdateDroppedRecordOnBoard';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-record/record-form/hooks/useCompleteRecordUpdate', () => ({
  useCompleteRecordUpdate: () => ({
    completeRecordUpdate: async ({
      updateInput,
    }: {
      updateInput: Record<string, unknown>;
    }) => updateInput,
  }),
}));

type UpdateOneRecord = ContextType<
  typeof RecordBoardContext
>['updateOneRecord'];

const instanceId = 'record-board-id';

const opportunityObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('opportunity');

const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunityObjectMetadataItem,
  fieldName: 'stage',
});

const recordGroups = [
  { id: 'new-group', value: 'NEW' },
  { id: 'meeting-group', value: 'MEETING' },
  { id: 'won-group', value: 'WON' },
];

const getLaneRecordIds = (recordGroupId: string) =>
  jotaiStore.get(
    recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
      instanceId,
      familyKey: recordGroupId,
    }),
  );

const getRecord = (recordId: string) =>
  jotaiStore.get(recordStoreFamilyState.atomFamily(recordId));

const renderUpdateDroppedRecordOnBoard = (updateOneRecord: UpdateOneRecord) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={jotaiStore}>
      <ViewComponentInstanceContext.Provider value={{ instanceId }}>
        <RecordBoardContext.Provider
          value={{
            objectMetadataItem: opportunityObjectMetadataItem,
            selectFieldMetadataItem: stageField,
            createOneRecord: () => {},
            updateOneRecord,
            deleteOneRecord: async () => {},
            recordBoardId: instanceId,
            objectPermissions: getDefaultObjectPermissions(),
          }}
        >
          {children}
        </RecordBoardContext.Provider>
      </ViewComponentInstanceContext.Provider>
    </JotaiProvider>
  );

  return renderHook(() => useUpdateDroppedRecordOnBoard(), {
    wrapper: Wrapper,
  }).result;
};

describe('useUpdateDroppedRecordOnBoard', () => {
  beforeEach(() => {
    resetJotaiStore();

    jotaiStore.set(
      recordGroupIdsComponentState.atomFamily({ instanceId }),
      recordGroups.map(({ id }) => id),
    );

    recordGroups.forEach(({ id, value }, position) =>
      jotaiStore.set(recordGroupDefinitionFamilyState.atomFamily(id), {
        id,
        value,
        position,
        type: RecordGroupDefinitionType.Value,
        title: value,
        color: 'blue',
        isVisible: true,
      }),
    );

    jotaiStore.set(
      recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
        instanceId,
        familyKey: 'new-group',
      }),
      ['a', 'b', 'c'],
    );
    jotaiStore.set(
      recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
        instanceId,
        familyKey: 'meeting-group',
      }),
      ['d'],
    );

    [
      { id: 'a', stage: 'NEW', position: 1 },
      { id: 'b', stage: 'NEW', position: 2 },
      { id: 'c', stage: 'NEW', position: 3 },
      { id: 'd', stage: 'MEETING', position: 1 },
    ].forEach((record) =>
      jotaiStore.set(recordStoreFamilyState.atomFamily(record.id), {
        ...record,
        __typename: 'Opportunity',
      }),
    );
  });

  it('should keep the card in the target lane when the update succeeds', async () => {
    const updateOneRecord: jest.MockedFunction<UpdateOneRecord> = jest.fn();
    updateOneRecord.mockResolvedValue({});
    const result = renderUpdateDroppedRecordOnBoard(updateOneRecord);

    await act(() =>
      result.current.updateDroppedRecordOnBoard(
        { recordId: 'b', position: 2 },
        'MEETING',
      ),
    );

    expect(updateOneRecord).toHaveBeenCalledTimes(1);
    expect(updateOneRecord).toHaveBeenCalledWith({
      idToUpdate: 'b',
      updateOneRecordInput: { stage: 'MEETING', position: 2 },
    });

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'c']);
    expect(getLaneRecordIds('meeting-group')).toEqual(['d', 'b']);
    expect(getRecord('b')).toMatchObject({ stage: 'MEETING', position: 2 });
  });

  it('should move the card back to its original lane when the update fails', async () => {
    const updateError = new Error('User does not have permission.');
    const result = renderUpdateDroppedRecordOnBoard(async () => {
      throw updateError;
    });

    await act(() =>
      expect(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'MEETING',
        ),
      ).rejects.toBe(updateError),
    );

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'b', 'c']);
    expect(getLaneRecordIds('meeting-group')).toEqual(['d']);
    expect(getRecord('b')).toMatchObject({ stage: 'NEW', position: 2 });
  });

  it('should restore the original order when a move inside the same lane fails', async () => {
    const result = renderUpdateDroppedRecordOnBoard(async () => {
      throw new Error('User does not have permission.');
    });

    await act(() =>
      expect(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'a', position: 4 },
          'NEW',
        ),
      ).rejects.toThrow(),
    );

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'b', 'c']);
    expect(getRecord('a')).toMatchObject({ stage: 'NEW', position: 1 });
  });

  it('should leave the board alone when the card moved again before the update failed', async () => {
    const result = renderUpdateDroppedRecordOnBoard(async () => {
      jotaiStore.set(recordStoreFamilyState.atomFamily('b'), {
        id: 'b',
        stage: 'MEETING',
        position: 0,
        __typename: 'Opportunity',
      });
      jotaiStore.set(
        recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
          instanceId,
          familyKey: 'meeting-group',
        }),
        ['b', 'd'],
      );
      throw new Error('User does not have permission.');
    });

    await act(() =>
      expect(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'MEETING',
        ),
      ).rejects.toThrow(),
    );

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'c']);
    expect(getLaneRecordIds('meeting-group')).toEqual(['b', 'd']);
    expect(getRecord('b')).toMatchObject({ stage: 'MEETING', position: 0 });
  });

  it('should not undo a newer drop of the card when an earlier update fails', async () => {
    const rejectUpdates: ((error: Error) => void)[] = [];
    const updateOneRecord: jest.MockedFunction<UpdateOneRecord> = jest.fn();
    updateOneRecord
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectUpdates.push(reject);
          }),
      )
      .mockResolvedValue({});

    const result = renderUpdateDroppedRecordOnBoard(updateOneRecord);

    const drops: Promise<void>[] = [];

    await act(async () => {
      drops.push(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'MEETING',
        ),
      );
      drops[0].catch(() => {});
    });

    await act(async () => {
      await result.current.updateDroppedRecordOnBoard(
        { recordId: 'b', position: 2 },
        'NEW',
      );
      await result.current.updateDroppedRecordOnBoard(
        { recordId: 'b', position: 2 },
        'MEETING',
      );
    });

    await act(async () => {
      rejectUpdates[0](new Error('User does not have permission.'));
      await expect(drops[0]).rejects.toThrow();
    });

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'c']);
    expect(getLaneRecordIds('meeting-group')).toEqual(['d', 'b']);
    expect(getRecord('b')).toMatchObject({ stage: 'MEETING', position: 2 });
  });

  it('should move the card back to its first lane when two pending drops both fail', async () => {
    const rejectUpdates: ((error: Error) => void)[] = [];
    const updateOneRecord: jest.MockedFunction<UpdateOneRecord> = jest.fn();
    updateOneRecord.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectUpdates.push(reject);
        }),
    );

    const result = renderUpdateDroppedRecordOnBoard(updateOneRecord);

    const drops: Promise<void>[] = [];

    await act(async () => {
      drops.push(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'MEETING',
        ),
      );
    });

    await act(async () => {
      drops.push(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'WON',
        ),
      );
    });

    drops.forEach((drop) => drop.catch(() => {}));

    await act(async () => {
      rejectUpdates[1](new Error('User does not have permission.'));
      await expect(drops[1]).rejects.toThrow();
      rejectUpdates[0](new Error('User does not have permission.'));
      await expect(drops[0]).rejects.toThrow();
    });

    expect(getLaneRecordIds('new-group')).toEqual(['a', 'b', 'c']);
    expect(getLaneRecordIds('meeting-group')).toEqual(['d']);
    expect(getLaneRecordIds('won-group')).toEqual([]);
    expect(getRecord('b')).toMatchObject({ stage: 'NEW', position: 2 });
  });
});
