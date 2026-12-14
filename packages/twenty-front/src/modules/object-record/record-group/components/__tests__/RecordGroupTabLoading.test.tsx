import { act, render, renderHook, screen } from '@testing-library/react';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useProcessRecordGroupDrop } from '@/object-record/record-drag/hooks/useProcessRecordGroupDrop';
import { draggedRecordIdsComponentState } from '@/object-record/record-drag/states/draggedRecordIdsComponentState';
import { ALL_RECORD_GROUPS_TAB_ID } from '@/object-record/record-group/constants/AllRecordGroupsTabId';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { recordGroupTabRecordCountByGroupIdComponentState } from '@/object-record/record-group/states/recordGroupTabRecordCountByGroupIdComponentState';
import { selectedRecordGroupTabIdComponentState } from '@/object-record/record-group/states/selectedRecordGroupTabIdComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { recordIndexShouldDisplayGroupsAsTabsComponentState } from '@/object-record/record-index/states/recordIndexShouldDisplayGroupsAsTabsComponentState';
import { recordIndexShouldHideEmptyRecordGroupsComponentState } from '@/object-record/record-index/states/recordIndexShouldHideEmptyRecordGroupsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { RecordListRecordGroupsBody } from '@/object-record/record-list/components/RecordListRecordGroupsBody';
import { RecordTableRecordGroupBodyEffects } from '@/object-record/record-table/record-table-body/components/RecordTableRecordGroupBodyEffects';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { ViewType } from '@/views/types/ViewType';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockUpdateOneRecord = jest.fn();

jest.mock('@/object-record/hooks/useUpdateOneRecord', () => ({
  useUpdateOneRecord: () => ({ updateOneRecord: mockUpdateOneRecord }),
}));

jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({ objectNameSingular: 'opportunity' }),
}));

jest.mock('@/ui/layout/dialog/hooks/useDialog', () => ({
  useDialog: () => ({ openDialog: jest.fn() }),
}));

jest.mock(
  '@/object-record/record-index/components/RecordIndexGroupAggregatesDataLoader',
  () => ({ RecordIndexGroupAggregatesDataLoader: () => null }),
);

jest.mock(
  '@/object-record/record-list/components/RecordListRecordGroup',
  () => ({
    RecordListRecordGroup: () => {
      const { useCurrentRecordGroupId } = jest.requireActual(
        '@/object-record/record-group/hooks/useCurrentRecordGroupId',
      );
      return <div>{`rows ${useCurrentRecordGroupId()}`}</div>;
    },
  }),
);

jest.mock(
  '@/object-record/record-table/record-table-body/components/RecordTableRecordGroupBodyEffect',
  () => ({
    RecordTableRecordGroupBodyEffect: () => {
      const { useCurrentRecordGroupId } = jest.requireActual(
        '@/object-record/record-group/hooks/useCurrentRecordGroupId',
      );
      return <div>{`rows ${useCurrentRecordGroupId()}`}</div>;
    },
  }),
);

jest.mock(
  '@/object-record/record-table/record-table-body/components/RecordTableRecordGroupSSEReconnectEffect',
  () => ({
    RecordTableRecordGroupSSEReconnectEffect: () => {
      const { useCurrentRecordGroupId } = jest.requireActual(
        '@/object-record/record-group/hooks/useCurrentRecordGroupId',
      );
      return <div>{`reconnect ${useCurrentRecordGroupId()}`}</div>;
    },
  }),
);

const view = { instanceId: 'instanceId' };
const selectedTab = selectedRecordGroupTabIdComponentState.atomFamily(view);
const displayTabs =
  recordIndexShouldDisplayGroupsAsTabsComponentState.atomFamily(view);

const getWrapper = (viewType: ViewType) =>
  getJestMetadataAndApolloMocksWrapper({
    onInitializeJotaiStore: (store) => {
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          { key: FeatureFlagKey.IS_RECORD_GROUP_TABS_ENABLED, value: true },
        ],
      });
      store.set(recordIndexViewTypeState.atomFamily(view), viewType);
      store.set(displayTabs, true);
      store.set(recordGroupIdsComponentState.atomFamily(view), [
        'new',
        'meeting',
      ]);
      store.set(
        recordIndexShouldHideEmptyRecordGroupsComponentState.atomFamily(view),
        true,
      );

      for (const [position, id] of ['new', 'meeting'].entries()) {
        store.set(recordGroupDefinitionFamilyState.atomFamily(id), {
          id,
          type: RecordGroupDefinitionType.Value,
          title: id,
          value: id,
          color: 'blue',
          position,
          isVisible: true,
        });
      }
    },
  });

describe('record group tab loading', () => {
  it.each([ViewType.TABLE, ViewType.LIST])(
    'mounts only the active group loader in a %s, including automatic tab changes',
    (viewType) => {
      render(
        viewType === ViewType.TABLE ? (
          <RecordTableRecordGroupBodyEffects />
        ) : (
          <RecordListRecordGroupsBody />
        ),
        { wrapper: getWrapper(viewType) },
      );

      expect(screen.getByText('rows new')).toBeInTheDocument();
      expect(screen.queryByText('rows meeting')).not.toBeInTheDocument();

      act(() => jotaiStore.set(selectedTab, 'meeting'));
      expect(screen.getByText('rows meeting')).toBeInTheDocument();
      expect(screen.queryByText('rows new')).not.toBeInTheDocument();
      if (viewType === ViewType.TABLE) {
        expect(screen.getByText('reconnect meeting')).toBeInTheDocument();
        expect(screen.queryByText('reconnect new')).not.toBeInTheDocument();
      }

      act(() =>
        jotaiStore.set(
          recordGroupTabRecordCountByGroupIdComponentState.atomFamily(view),
          { new: 2, meeting: 0 },
        ),
      );
      expect(screen.getByText('rows new')).toBeInTheDocument();
      expect(screen.queryByText('rows meeting')).not.toBeInTheDocument();

      act(() => jotaiStore.set(selectedTab, ALL_RECORD_GROUPS_TAB_ID));
      expect(screen.queryByText(/^rows /)).not.toBeInTheDocument();

      act(() => jotaiStore.set(displayTabs, false));
      expect(screen.getAllByText(/^rows /)).toHaveLength(2);
    },
  );

  it('appends records dropped on an unloaded group tab in selection order', async () => {
    const { result } = renderHook(() => useProcessRecordGroupDrop(), {
      wrapper: getWrapper(ViewType.TABLE),
    });
    act(() => {
      jotaiStore.set(
        recordIndexGroupFieldMetadataItemComponentState.atomFamily(view),
        getMockFieldMetadataItemOrThrow({
          objectMetadataItem: getMockObjectMetadataItemOrThrow('opportunity'),
          fieldName: 'stage',
        }),
      );
      jotaiStore.set(draggedRecordIdsComponentState.atomFamily(view), [
        'a',
        'b',
      ]);
    });
    const dropped = result.current.processRecordGroupDrop({
      draggedRecordId: 'a',
      sourceDroppableId: 'new',
      destinationDroppableId: 'meeting',
      destinationIndex: 0,
    });
    expect(mockUpdateOneRecord).toHaveBeenCalledTimes(1);
    await dropped;
    expect(mockUpdateOneRecord.mock.calls.map(([args]) => args)).toEqual(
      ['a', 'b'].map((idToUpdate) => ({
        idToUpdate,
        objectNameSingular: 'opportunity',
        updateOneRecordInput: { position: 'last', stage: 'meeting' },
      })),
    );
  });
});
