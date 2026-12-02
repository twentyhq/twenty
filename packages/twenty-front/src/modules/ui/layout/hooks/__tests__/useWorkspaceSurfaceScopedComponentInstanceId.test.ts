import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/utils/getWorkspaceSurfaceScopedComponentInstanceId';

describe('getWorkspaceSurfaceScopedComponentInstanceId', () => {
  it('keeps main-surface component IDs unchanged', () => {
    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId: 'table',
        surfaceInstanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      }),
    ).toBe('table');
  });

  it('separates instances of the same record in two main panes', () => {
    const componentInstanceId = 'record-show-sales';
    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId,
        surfaceInstanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      }),
    ).toBe(`${componentInstanceId}-${SPLIT_VIEW_SECOND_PANE_INSTANCE_ID}`);
  });

  it('scopes reusable component IDs once per side-panel instance', () => {
    const args = {
      surfaceInstanceId: 'panel-1',
    };

    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        ...args,
        componentInstanceId: 'table',
      }),
    ).toBe('table-panel-1');
    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        ...args,
        componentInstanceId: 'table-panel-1',
      }),
    ).toBe('table-panel-1');
  });

  it('preserves a component ID that is already the side-panel instance ID', () => {
    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId: 'panel-1',
        surfaceInstanceId: 'panel-1',
      }),
    ).toBe('panel-1');
  });

  it('preserves a missing component ID', () => {
    expect(
      getWorkspaceSurfaceScopedComponentInstanceId({
        componentInstanceId: '',
        surfaceInstanceId: 'panel-1',
      }),
    ).toBe('');
  });
});
