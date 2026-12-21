import { computeViewPositionsAfterReorder } from '@/views/view-settings/utils/computeViewPositionsAfterReorder';

const toViews = (ids: string[]) => ids.map((id) => ({ id }));

describe('computeViewPositionsAfterReorder', () => {
  it('should only swap the views of the reordered section', () => {
    const positionByViewId = computeViewPositionsAfterReorder({
      orderedViews: toViews(['workspace-1', 'app-1', 'workspace-2', 'app-2']),
      sectionViews: toViews(['app-1', 'app-2']),
      fromIndex: 1,
      toIndex: 0,
    });

    expect(positionByViewId).toEqual({
      'workspace-1': 0,
      'app-2': 1,
      'workspace-2': 2,
      'app-1': 3,
    });
  });

  it('should keep a section after the views placed before it', () => {
    const positionByViewId = computeViewPositionsAfterReorder({
      orderedViews: toViews(['workspace-1', 'workspace-2', 'app-1', 'app-2']),
      sectionViews: toViews(['app-1', 'app-2']),
      fromIndex: 0,
      toIndex: 1,
    });

    expect(positionByViewId).toEqual({
      'workspace-1': 0,
      'workspace-2': 1,
      'app-2': 2,
      'app-1': 3,
    });
  });
});
