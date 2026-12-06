import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { RecordBoardContext } from '@/object-record/record-board/contexts/RecordBoardContext';
import { RecordBoardComponentInstanceContext } from '@/object-record/record-board/states/contexts/RecordBoardComponentInstanceContext';
import { useProcessBoardCardDrop } from '@/object-record/record-drag/hooks/useProcessBoardCardDrop';
import { draggedRecordIdsComponentState } from '@/object-record/record-drag/states/draggedRecordIdsComponentState';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { RecordSortsComponentInstanceContext } from '@/object-record/record-sort/states/context/RecordSortsComponentInstanceContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockUpdateDroppedRecordOnBoard = jest.fn();
const mockTriggerRecordBoardInitialQuery = jest.fn();

jest.mock(
  '@/object-record/record-drag/hooks/useUpdateDroppedRecordOnBoard',
  () => ({
    useUpdateDroppedRecordOnBoard: () => ({
      updateDroppedRecordOnBoard: mockUpdateDroppedRecordOnBoard,
    }),
  }),
);

jest.mock(
  '@/object-record/record-board/hooks/useTriggerRecordBoardInitialQuery',
  () => ({
    useTriggerRecordBoardInitialQuery: () => ({
      triggerRecordBoardInitialQuery: mockTriggerRecordBoardInitialQuery,
    }),
  }),
);

jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({ recordIndexId: 'record-index-id' }),
}));

jest.mock('@/ui/layout/dialog/hooks/useDialog', () => ({
  useDialog: () => ({ openDialog: jest.fn() }),
}));

const instanceId = 'record-board-id';

const opportunityObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('opportunity');

const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunityObjectMetadataItem,
  fieldName: 'stage',
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <ViewComponentInstanceContext.Provider value={{ instanceId }}>
      <RecordBoardComponentInstanceContext.Provider value={{ instanceId }}>
        <RecordSelectionComponentInstanceContext.Provider
          value={{ instanceId }}
        >
          <RecordSortsComponentInstanceContext.Provider value={{ instanceId }}>
            <RecordBoardContext.Provider
              value={{
                objectMetadataItem: opportunityObjectMetadataItem,
                selectFieldMetadataItem: stageField,
                createOneRecord: () => {},
                updateOneRecord: async () => {},
                deleteOneRecord: async () => {},
                recordBoardId: instanceId,
                objectPermissions: getDefaultObjectPermissions(),
              }}
            >
              {children}
            </RecordBoardContext.Provider>
          </RecordSortsComponentInstanceContext.Provider>
        </RecordSelectionComponentInstanceContext.Provider>
      </RecordBoardComponentInstanceContext.Provider>
    </ViewComponentInstanceContext.Provider>
  </JotaiProvider>
);

const renderProcessBoardCardDrop = () =>
  renderHook(() => useProcessBoardCardDrop(), { wrapper: Wrapper }).result;

const dropTwoCardsInMeeting = (
  result: ReturnType<typeof renderProcessBoardCardDrop>,
) =>
  result.current.processBoardCardDrop({
    draggedRecordId: 'a',
    sourceDroppableId: 'new-group',
    destinationDroppableId: 'meeting-group',
    destinationIndex: 0,
  });

describe('useProcessBoardCardDrop', () => {
  beforeEach(() => {
    resetJotaiStore();
    mockUpdateDroppedRecordOnBoard.mockReset();
    mockTriggerRecordBoardInitialQuery.mockReset();

    jotaiStore.set(
      recordGroupDefinitionFamilyState.atomFamily('meeting-group'),
      {
        id: 'meeting-group',
        value: 'MEETING',
        position: 1,
        type: RecordGroupDefinitionType.Value,
        title: 'MEETING',
        color: 'blue',
        isVisible: true,
      },
    );

    jotaiStore.set(
      recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
        instanceId,
        familyKey: 'meeting-group',
      }),
      ['d'],
    );

    jotaiStore.set(draggedRecordIdsComponentState.atomFamily({ instanceId }), [
      'a',
      'b',
    ]);

    [
      { id: 'a', stage: 'NEW', position: 1 },
      { id: 'b', stage: 'NEW', position: 2 },
      { id: 'd', stage: 'MEETING', position: 1 },
    ].forEach((record) =>
      jotaiStore.set(recordStoreFamilyState.atomFamily(record.id), {
        ...record,
        __typename: 'Opportunity',
      }),
    );
  });

  it('should not reload the board when every dropped card is saved', async () => {
    mockUpdateDroppedRecordOnBoard.mockResolvedValue(undefined);

    const result = renderProcessBoardCardDrop();

    await act(() => dropTwoCardsInMeeting(result));

    expect(mockUpdateDroppedRecordOnBoard).toHaveBeenCalledTimes(2);
    expect(mockTriggerRecordBoardInitialQuery).not.toHaveBeenCalled();
  });

  it('should reload the board once and surface the error when dropped cards are refused', async () => {
    const updateError = new Error('User does not have permission.');
    mockUpdateDroppedRecordOnBoard.mockRejectedValue(updateError);

    const result = renderProcessBoardCardDrop();

    await act(() =>
      expect(dropTwoCardsInMeeting(result)).rejects.toBe(updateError),
    );

    expect(mockUpdateDroppedRecordOnBoard).toHaveBeenCalledTimes(2);
    expect(mockTriggerRecordBoardInitialQuery).toHaveBeenCalledTimes(1);
    expect(mockTriggerRecordBoardInitialQuery).toHaveBeenCalledWith({
      shouldResetScroll: false,
    });
  });
});
