import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { getRecordIndexIdForWorkspaceSurface } from '@/object-record/record-index/utils/getRecordIndexIdForWorkspaceSurface';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';

const list = { objectNamePlural: 'people', viewId: 'everyone' };

describe('getRecordIndexIdForWorkspaceSurface', () => {
  it('keeps the same view independent in each split pane', () => {
    const mainListId = getRecordIndexIdForWorkspaceSurface({
      ...list,
      workspaceSurface: {
        type: 'main',
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
        ownsRouteLocation: true,
      },
    });
    const secondPaneListId = getRecordIndexIdForWorkspaceSurface({
      ...list,
      workspaceSurface: {
        type: 'main',
        instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
        ownsRouteLocation: false,
      },
    });

    expect(mainListId).toBe('people-everyone');
    expect(secondPaneListId).toBe('split-view-second-pane-people-everyone');
  });

  it('lets a side panel read the list from the context store it targets', () => {
    const workspaceSurface = {
      type: 'side-panel' as const,
      instanceId: 'panel-page',
      ownsRouteLocation: false,
    };

    expect(
      getRecordIndexIdForWorkspaceSurface({
        ...list,
        workspaceSurface,
        contextStoreInstanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
    ).toBe('people-everyone');
    expect(
      getRecordIndexIdForWorkspaceSurface({
        ...list,
        workspaceSurface,
        contextStoreInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      }),
    ).toBe('split-view-second-pane-people-everyone');
    expect(
      getRecordIndexIdForWorkspaceSurface({
        ...list,
        workspaceSurface,
        contextStoreInstanceId: 'panel-page',
      }),
    ).toBe('people-everyone-panel-page');
  });
});
