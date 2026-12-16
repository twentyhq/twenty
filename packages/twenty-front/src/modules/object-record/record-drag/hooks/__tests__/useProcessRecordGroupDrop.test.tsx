import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { FeatureFlagKey } from 'twenty-shared/types';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useProcessRecordGroupDrop } from '@/object-record/record-drag/hooks/useProcessRecordGroupDrop';
import { draggedRecordIdsComponentState } from '@/object-record/record-drag/states/draggedRecordIdsComponentState';
import { recordGroupDefinitionFamilyState } from '@/object-record/record-group/states/recordGroupDefinitionFamilyState';
import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { RecordGroupDefinitionType } from '@/object-record/record-group/types/RecordGroupDefinition';
import { recordIndexGroupFieldMetadataItemComponentState } from '@/object-record/record-index/states/recordIndexGroupFieldMetadataComponentState';
import { recordIndexShouldDisplayGroupsAsTabsComponentState } from '@/object-record/record-index/states/recordIndexShouldDisplayGroupsAsTabsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { ViewType } from '@/views/types/ViewType';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { JestRecordIndexContextProviderWrapper } from '~/testing/jest/JestRecordIndexContextProviderWrapper';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockUpdateOneRecord = jest.fn();

jest.mock('@/object-record/hooks/useUpdateOneRecord', () => ({
  useUpdateOneRecord: () => ({ updateOneRecord: mockUpdateOneRecord }),
}));

const view = { instanceId: 'instanceId' };
const objectMetadataItem = getMockObjectMetadataItemOrThrow('opportunity');

const dropOnMeeting = ({
  shouldDisplayTabs,
}: {
  shouldDisplayTabs: boolean;
}) => {
  const BaseWrapper = getJestMetadataAndApolloMocksWrapper({
    onInitializeJotaiStore: (store) => {
      store.set(currentWorkspaceState.atom, {
        ...mockCurrentWorkspace,
        featureFlags: [
          { key: FeatureFlagKey.IS_RECORD_GROUP_TABS_ENABLED, value: true },
        ],
      });
      store.set(recordIndexViewTypeState.atomFamily(view), ViewType.TABLE);
      store.set(
        recordIndexShouldDisplayGroupsAsTabsComponentState.atomFamily(view),
        shouldDisplayTabs,
      );
      store.set(recordGroupIdsComponentState.atomFamily(view), [
        'new',
        'meeting',
      ]);
      store.set(recordGroupDefinitionFamilyState.atomFamily('meeting'), {
        id: 'meeting',
        type: RecordGroupDefinitionType.Value,
        title: 'Meeting',
        value: 'MEETING',
        color: 'blue',
        position: 1,
        isVisible: true,
      });
      store.set(
        recordIndexGroupFieldMetadataItemComponentState.atomFamily(view),
        getMockFieldMetadataItemOrThrow({
          objectMetadataItem,
          fieldName: 'stage',
        }),
      );
      store.set(draggedRecordIdsComponentState.atomFamily(view), ['a', 'b']);
    },
  });
  const { result } = renderHook(() => useProcessRecordGroupDrop(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <BaseWrapper>
        <JestRecordIndexContextProviderWrapper
          objectMetadataItem={objectMetadataItem}
        >
          {children}
        </JestRecordIndexContextProviderWrapper>
      </BaseWrapper>
    ),
  });

  return result.current.processRecordGroupDrop({
    draggedRecordId: 'a',
    sourceDroppableId: 'new',
    destinationDroppableId: 'meeting',
    destinationIndex: 0,
  });
};

describe('useProcessRecordGroupDrop', () => {
  beforeEach(() => {
    mockUpdateOneRecord.mockReset();
  });

  it('appends to an unloaded tab one record at a time in selection order', async () => {
    let finishFirstMove: () => void = () => {};
    mockUpdateOneRecord.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishFirstMove = resolve;
      }),
    );

    const drop = dropOnMeeting({ shouldDisplayTabs: true });

    expect(mockUpdateOneRecord).toHaveBeenCalledTimes(1);
    finishFirstMove();
    await drop;

    expect(mockUpdateOneRecord.mock.calls.map(([args]) => args)).toEqual(
      ['a', 'b'].map((idToUpdate) => ({
        idToUpdate,
        objectNameSingular: 'opportunity',
        updateOneRecordInput: { position: 'last', stage: 'MEETING' },
      })),
    );
  });

  it('assigns numeric positions in an empty group outside tabs', async () => {
    await dropOnMeeting({ shouldDisplayTabs: false });

    expect(
      mockUpdateOneRecord.mock.calls.map(([args]) => args.updateOneRecordInput),
    ).toEqual([
      { position: 1, stage: 'MEETING' },
      { position: 2, stage: 'MEETING' },
    ]);
  });
});
