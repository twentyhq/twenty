import { act, renderHook } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { ALL_RECORD_GROUPS_TAB_ID } from '@/object-record/record-group/constants/AllRecordGroupsTabId';
import { useDisplayedRecordGroupIds } from '@/object-record/record-group/hooks/useDisplayedRecordGroupIds';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { recordGroupTabRecordCountByGroupIdComponentState } from '@/object-record/record-group/states/recordGroupTabRecordCountByGroupIdComponentState';
import { selectedRecordGroupTabIdComponentState } from '@/object-record/record-group/states/selectedRecordGroupTabIdComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexShouldDisplayGroupsAsTabsComponentState } from '@/object-record/record-index/states/recordIndexShouldDisplayGroupsAsTabsComponentState';
import { recordIndexShouldHideEmptyRecordGroupsComponentState } from '@/object-record/record-index/states/recordIndexShouldHideEmptyRecordGroupsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { ViewType } from '@/views/types/ViewType';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const view = { instanceId: 'record-index-id' };
const groupIds = ['new', 'meeting'];
const selectedTab = selectedRecordGroupTabIdComponentState.atomFamily(view);
const shouldDisplayTabs =
  recordIndexShouldDisplayGroupsAsTabsComponentState.atomFamily(view);

const Wrapper = ({ children }: { children: ReactNode }) => (
  <JotaiProvider store={jotaiStore}>
    <ViewComponentInstanceContext.Provider value={view}>
      {children}
    </ViewComponentInstanceContext.Provider>
  </JotaiProvider>
);

describe('useDisplayedRecordGroupIds', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        { key: FeatureFlagKey.IS_RECORD_GROUP_TABS_ENABLED, value: true },
      ],
    });
    jotaiStore.set(shouldDisplayTabs, true);
    jotaiStore.set(recordGroupIdsComponentState.atomFamily(view), groupIds);

    for (const [position, id] of groupIds.entries()) {
      jotaiStore.set(recordGroupDefinitionFamilyState.atomFamily(id), {
        id,
        type: RecordGroupDefinitionType.Value,
        title: id,
        value: id,
        color: 'blue',
        position,
        isVisible: true,
      });
    }
  });

  it.each([ViewType.TABLE, ViewType.LIST])(
    'returns only the active group in a %s and no group for All',
    (viewType) => {
      jotaiStore.set(recordIndexViewTypeState.atomFamily(view), viewType);
      const { result } = renderHook(
        () => useDisplayedRecordGroupIds(groupIds),
        {
          wrapper: Wrapper,
        },
      );

      expect(result.current.displayedRecordGroupIds).toEqual(['new']);

      act(() => jotaiStore.set(selectedTab, 'meeting'));
      expect(result.current.displayedRecordGroupIds).toEqual(['meeting']);

      act(() => jotaiStore.set(selectedTab, ALL_RECORD_GROUPS_TAB_ID));
      expect(result.current.displayedRecordGroupIds).toEqual([]);

      act(() => jotaiStore.set(shouldDisplayTabs, false));
      expect(result.current.displayedRecordGroupIds).toEqual(groupIds);
    },
  );

  it('switches to the first nonempty group when the selected tab becomes empty', () => {
    jotaiStore.set(recordIndexViewTypeState.atomFamily(view), ViewType.TABLE);
    jotaiStore.set(
      recordIndexShouldHideEmptyRecordGroupsComponentState.atomFamily(view),
      true,
    );
    jotaiStore.set(selectedTab, 'meeting');
    const { result } = renderHook(() => useDisplayedRecordGroupIds(groupIds), {
      wrapper: Wrapper,
    });
    expect(result.current.displayedRecordGroupIds).toEqual(['meeting']);

    act(() =>
      jotaiStore.set(
        recordGroupTabRecordCountByGroupIdComponentState.atomFamily(view),
        { new: 2, meeting: 0 },
      ),
    );
    expect(result.current.displayedRecordGroupIds).toEqual(['new']);
  });
});
