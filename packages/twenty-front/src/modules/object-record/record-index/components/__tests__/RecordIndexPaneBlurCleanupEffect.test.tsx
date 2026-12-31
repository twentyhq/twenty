import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { RecordIndexFocusRestoreEffect } from '@/object-record/record-index/components/RecordIndexFocusRestoreEffect';
import { RecordIndexPaneBlurCleanupEffect } from '@/object-record/record-index/components/RecordIndexPaneBlurCleanupEffect';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useFocusedRecordListRow } from '@/object-record/record-list/hooks/useFocusedRecordListRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { PageFocusId } from '@/types/PageFocusId';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { JestRecordIndexContextProviderWrapper } from '~/testing/jest/JestRecordIndexContextProviderWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const FIRST_PANE: PaneContextValue = {
  panePosition: 'first',
  isFocused: () => jotaiStore.get(focusedPanePositionState.atom) === 'first',
  getLocation: () => null,
  openInSecondPane: jest.fn(),
  openInSamePane: jest.fn(),
  openOutsideSplitView: jest.fn(),
  openInFullPage: jest.fn(),
  closeSecondPane: jest.fn(),
};

const RECORD_INDEX_PAGE_FOCUS_ITEM = {
  focusId: PageFocusId.RecordIndex,
  componentInstance: {
    componentType: FocusComponentType.PAGE,
    componentInstanceId: PageFocusId.RecordIndex,
  },
  globalHotkeysConfig: {
    enableGlobalHotkeysWithModifiers: true,
    enableGlobalHotkeysConflictingWithKeyboard: true,
  },
};

const getFocusedComponentTypes = () =>
  jotaiStore
    .get(focusStackState.atom)
    .map(({ componentInstance }) => componentInstance.componentType);

const useRecordIndexFocus = () => {
  const { recordIndexId } = useRecordIndexContextOrThrow();
  const { focusRecordTableRow, unfocusRecordTableRow } =
    useFocusedRecordTableRow(recordIndexId);
  const { focusBoardCard, unfocusBoardCard } =
    useFocusedRecordBoardCard(recordIndexId);
  const { focusRecordListRow, unfocusRecordListRow } =
    useFocusedRecordListRow(recordIndexId);

  return {
    [FocusComponentType.RECORD_TABLE_ROW]: {
      focus: () => focusRecordTableRow(0),
      unfocus: unfocusRecordTableRow,
    },
    [FocusComponentType.RECORD_BOARD_CARD]: {
      focus: () => focusBoardCard({ rowIndex: 0, columnIndex: 0 }),
      unfocus: unfocusBoardCard,
    },
    [FocusComponentType.RECORD_LIST_ROW]: {
      focus: () => focusRecordListRow('record-id'),
      unfocus: unfocusRecordListRow,
    },
  };
};

describe('RecordIndexPaneBlurCleanupEffect', () => {
  it.each([
    FocusComponentType.RECORD_TABLE_ROW,
    FocusComponentType.RECORD_BOARD_CARD,
    FocusComponentType.RECORD_LIST_ROW,
  ] as const)(
    'should leave the keyboard focus of a %s when its pane loses focus and give it back when the list page is focused again',
    (focusComponentType) => {
      const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
        apolloMocks: [],
      });

      const wrapper = ({ children }: { children: ReactNode }) => (
        <BaseWrapper>
          <JestRecordIndexContextProviderWrapper
            objectMetadataItem={getMockObjectMetadataItemOrThrow('person')}
          >
            <PaneContext.Provider value={FIRST_PANE}>
              <RecordIndexPaneBlurCleanupEffect />
              <RecordIndexFocusRestoreEffect />
              {children}
            </PaneContext.Provider>
          </JestRecordIndexContextProviderWrapper>
        </BaseWrapper>
      );

      const { result } = renderHook(() => useRecordIndexFocus(), { wrapper });

      act(() => result.current[focusComponentType].focus());

      expect(getFocusedComponentTypes()).toEqual([focusComponentType]);

      act(() => jotaiStore.set(focusedPanePositionState.atom, 'second'));

      expect(getFocusedComponentTypes()).toEqual([]);

      act(() => {
        jotaiStore.set(focusedPanePositionState.atom, 'first');
        jotaiStore.set(focusStackState.atom, [RECORD_INDEX_PAGE_FOCUS_ITEM]);
      });

      expect(getFocusedComponentTypes()).toEqual([
        FocusComponentType.PAGE,
        focusComponentType,
      ]);

      act(() => {
        result.current[focusComponentType].unfocus();
        jotaiStore.set(focusStackState.atom, []);
      });
    },
  );
});
