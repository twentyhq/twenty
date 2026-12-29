import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { useSelectLoadedRecordsWhenAllSelected } from '@/object-record/record-selection/hooks/useSelectLoadedRecordsWhenAllSelected';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';

const instanceId = 'record-index-id';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <ViewComponentInstanceContext.Provider value={{ instanceId }}>
      <RecordSelectionComponentInstanceContext.Provider value={{ instanceId }}>
        {children}
      </RecordSelectionComponentInstanceContext.Provider>
    </ViewComponentInstanceContext.Provider>
  </JotaiProvider>
);

const loadSecondPage = ({ recordGroupId }: { recordGroupId?: string } = {}) => {
  const { result } = renderHook(() => useSelectLoadedRecordsWhenAllSelected(), {
    wrapper: Wrapper,
  });

  act(() => {
    result.current.selectLoadedRecordsWhenAllSelected({
      previouslyLoadedRecordIds: ['record-1', 'record-2'],
      loadedRecordIds: ['record-1', 'record-2', 'record-3'],
      recordGroupId,
    });
  });
};

const getSelectedRecordIds = () =>
  ['record-1', 'record-2', 'record-3'].filter((recordId) =>
    jotaiStore.get(
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId,
        familyKey: recordId,
      }),
    ),
  );

describe('useSelectLoadedRecordsWhenAllSelected', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(
      isRecordSelectedComponentFamilyState.atomFamily({
        instanceId,
        familyKey: 'record-1',
      }),
      true,
    );
  });

  it('selects the rows that just loaded and keeps an unchecked row unchecked when all rows are selected', () => {
    jotaiStore.set(
      hasUserSelectedAllRecordsComponentState.atomFamily({ instanceId }),
      true,
    );

    loadSecondPage();

    expect(getSelectedRecordIds()).toEqual(['record-1', 'record-3']);
  });

  it('selects every row of a group whose rows changed when all rows are selected, as the table does', () => {
    jotaiStore.set(
      hasUserSelectedAllRecordsComponentState.atomFamily({ instanceId }),
      true,
    );

    loadSecondPage({ recordGroupId: 'record-group-1' });

    expect(getSelectedRecordIds()).toEqual([
      'record-1',
      'record-2',
      'record-3',
    ]);
  });

  it('leaves the rows that just loaded unselected when rows were picked one by one', () => {
    loadSecondPage();

    expect(getSelectedRecordIds()).toEqual(['record-1']);
  });
});
