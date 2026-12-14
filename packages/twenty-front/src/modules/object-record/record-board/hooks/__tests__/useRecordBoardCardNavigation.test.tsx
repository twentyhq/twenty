import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useRecordBoardCardNavigation } from '@/object-record/record-board/hooks/useRecordBoardCardNavigation';
import { RecordBoardComponentInstanceContext } from '@/object-record/record-board/states/contexts/RecordBoardComponentInstanceContext';
import { isRecordBoardCardFocusedComponentFamilyState } from '@/object-record/record-board/states/isRecordBoardCardFocusedComponentFamilyState';
import { type BoardCardIndexes } from '@/object-record/record-board/types/BoardCardIndexes';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

const instanceId = 'record-index-id';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <ViewComponentInstanceContext.Provider value={{ instanceId }}>
      <RecordBoardComponentInstanceContext.Provider value={{ instanceId }}>
        {children}
      </RecordBoardComponentInstanceContext.Provider>
    </ViewComponentInstanceContext.Provider>
  </JotaiProvider>
);

const isCardShownAsFocused = ({ rowIndex, columnIndex }: BoardCardIndexes) =>
  jotaiStore.get(
    isRecordBoardCardFocusedComponentFamilyState.atomFamily({
      instanceId,
      familyKey: { rowIndex, columnIndex },
    }),
  );

describe('useRecordBoardCardNavigation', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(recordGroupIdsComponentState.atomFamily({ instanceId }), [
      'first-group',
      'second-group',
    ]);

    for (const [recordGroupId, position, recordIds] of [
      ['first-group', 0, ['a', 'b']],
      ['second-group', 1, ['c']],
    ] as const) {
      jotaiStore.set(
        recordGroupDefinitionFamilyState.atomFamily(recordGroupId),
        {
          id: recordGroupId,
          type: RecordGroupDefinitionType.Value,
          title: recordGroupId,
          value: recordGroupId,
          color: 'blue',
          position,
          isVisible: true,
        },
      );
      jotaiStore.set(
        recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
          instanceId,
          familyKey: recordGroupId,
        }),
        [...recordIds],
      );
    }
  });

  it('should show the card reached with the arrow keys as focused', () => {
    const { result } = renderHook(
      () => useRecordBoardCardNavigation(instanceId),
      { wrapper: Wrapper },
    );

    act(() => result.current.move('down'));
    expect(isCardShownAsFocused({ rowIndex: 0, columnIndex: 0 })).toBe(true);

    act(() => result.current.move('down'));
    expect(isCardShownAsFocused({ rowIndex: 0, columnIndex: 0 })).toBe(false);
    expect(isCardShownAsFocused({ rowIndex: 1, columnIndex: 0 })).toBe(true);

    act(() => result.current.move('right'));
    expect(isCardShownAsFocused({ rowIndex: 1, columnIndex: 0 })).toBe(false);
    expect(isCardShownAsFocused({ rowIndex: 0, columnIndex: 1 })).toBe(true);
  });
});
