import { act, renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { RecordIndexPaneBlurCleanupEffect } from '@/object-record/record-index/components/RecordIndexPaneBlurCleanupEffect';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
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
  expandToFullPage: jest.fn(),
  closeSecondPane: jest.fn(),
};

const getFocusedComponentTypes = () =>
  jotaiStore
    .get(focusStackState.atom)
    .map(({ componentInstance }) => componentInstance.componentType);

describe('RecordIndexPaneBlurCleanupEffect', () => {
  it('should leave the keyboard focus of a list whose pane loses focus', () => {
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
            {children}
          </PaneContext.Provider>
        </JestRecordIndexContextProviderWrapper>
      </BaseWrapper>
    );

    const { result } = renderHook(
      () =>
        useFocusedRecordTableRow(useRecordIndexContextOrThrow().recordIndexId),
      { wrapper },
    );

    act(() => result.current.focusRecordTableRow(0));

    expect(getFocusedComponentTypes()).toEqual([
      FocusComponentType.RECORD_TABLE_ROW,
    ]);

    act(() => jotaiStore.set(focusedPanePositionState.atom, 'second'));

    expect(getFocusedComponentTypes()).toEqual([]);
  });
});
