import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';

it.each([
  { isSurfaceRouteOwner: false, expected: 'people--split-view-second-pane' },
  { isSurfaceRouteOwner: true, expected: 'people--panel' },
])(
  'resolves the panel’s list while its view loads (owns route: $isSurfaceRouteOwner)',
  ({ isSurfaceRouteOwner, expected }) => {
    const recordIndexId = getRecordIndexIdForWorkspaceSurface({
      objectNamePlural: 'people',
      workspaceSurface: {
        type: 'side-panel',
        instanceId: 'panel',
        ownsRouteLocation: isSurfaceRouteOwner,
      },
      contextStoreInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
    });

    expect(recordIndexId).toBe(expected);
  },
);
