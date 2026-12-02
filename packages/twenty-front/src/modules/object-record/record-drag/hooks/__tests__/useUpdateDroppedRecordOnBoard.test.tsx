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

const mockTriggerRecordBoardInitialQuery = jest.fn();

jest.mock(
  '@/object-record/record-board/hooks/useTriggerRecordBoardInitialQuery',
  () => ({
    useTriggerRecordBoardInitialQuery: () => ({
      triggerRecordBoardInitialQuery: mockTriggerRecordBoardInitialQuery,
    }),
  }),
);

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
    mockTriggerRecordBoardInitialQuery.mockClear();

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

  it('should keep the card in the target lane without reloading the board when the update succeeds', async () => {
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
    expect(mockTriggerRecordBoardInitialQuery).not.toHaveBeenCalled();
  });

  it('should reload the board from the server when the update fails', async () => {
    const updateError = new Error('User does not have permission.');
    const updateOneRecord: jest.MockedFunction<UpdateOneRecord> = jest.fn();
    updateOneRecord.mockRejectedValue(updateError);
    const result = renderUpdateDroppedRecordOnBoard(updateOneRecord);

    await act(() =>
      expect(
        result.current.updateDroppedRecordOnBoard(
          { recordId: 'b', position: 2 },
          'MEETING',
        ),
      ).rejects.toBe(updateError),
    );

    expect(mockTriggerRecordBoardInitialQuery).toHaveBeenCalledTimes(1);
    expect(mockTriggerRecordBoardInitialQuery).toHaveBeenCalledWith({
      shouldResetScroll: false,
    });
  });
});
