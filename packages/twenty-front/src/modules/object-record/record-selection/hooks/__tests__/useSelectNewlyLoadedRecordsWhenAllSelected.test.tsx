import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

import { recordIndexRecordIdsByGroupComponentFamilyState } from '@/object-record/record-index/states/recordIndexRecordIdsByGroupComponentFamilyState';
import { NO_RECORD_GROUP_FAMILY_KEY } from '@/object-record/record-index/states/selectors/recordIndexAllRecordIdsComponentSelector';
import { useSelectNewlyLoadedRecordsWhenAllSelected } from '@/object-record/record-selection/hooks/useSelectNewlyLoadedRecordsWhenAllSelected';
import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { hasUserSelectedAllRecordsComponentState } from '@/object-record/record-selection/states/hasUserSelectedAllRecordsComponentState';
import { isRecordSelectedComponentFamilyState } from '@/object-record/record-selection/states/isRecordSelectedComponentFamilyState';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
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

const loadSecondPage = () => {
  jotaiStore.set(
    recordIndexRecordIdsByGroupComponentFamilyState.atomFamily({
      instanceId,
      familyKey: NO_RECORD_GROUP_FAMILY_KEY,
    }),
    ['record-1', 'record-2', 'record-3'],
  );

  const { result } = renderHook(
    () => useSelectNewlyLoadedRecordsWhenAllSelected(),
    { wrapper: Wrapper },
  );

  act(() => {
    result.current.selectNewlyLoadedRecordsWhenAllSelected({
      previouslyLoadedRecordIds: ['record-1', 'record-2'],
      loadedRecordIds: ['record-1', 'record-2', 'record-3'],
    });
  });
};

const getSelectedRecordIds = () =>
  jotaiStore.get(
    selectedRecordIdsComponentSelector.selectorFamily({ instanceId }),
  );

describe('useSelectNewlyLoadedRecordsWhenAllSelected', () => {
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

  it('leaves the rows that just loaded unselected when rows were picked one by one', () => {
    loadSecondPage();

    expect(getSelectedRecordIds()).toEqual(['record-1']);
  });
});
