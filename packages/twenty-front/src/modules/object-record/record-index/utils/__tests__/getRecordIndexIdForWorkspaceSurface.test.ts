import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';

it.each([
  { ownsRouteLocation: false, expected: 'people--split-view-second-pane' },
  { ownsRouteLocation: true, expected: 'people--panel' },
])(
  'resolves the panel’s list while its view loads (owns route: $ownsRouteLocation)',
  ({ ownsRouteLocation, expected }) => {
    const recordIndexId = getRecordIndexIdForWorkspaceSurface({
      objectNamePlural: 'people',
      workspaceSurface: {
        type: 'side-panel',
        instanceId: 'panel',
        ownsRouteLocation,
      },
      contextStoreInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
    });

    expect(recordIndexId).toBe(expected);
  },
);
