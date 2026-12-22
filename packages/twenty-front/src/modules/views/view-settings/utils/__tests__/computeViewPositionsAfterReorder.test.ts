import { computeViewPositionsAfterReorder } from '@/views/view-settings/utils/computeViewPositionsAfterReorder';

const toViews = (positionById: Record<string, number>) =>
  Object.entries(positionById).map(([id, position]) => ({ id, position }));

describe('computeViewPositionsAfterReorder', () => {
  it('should swap the positions of the reordered section only', () => {
    const positionByViewId = computeViewPositionsAfterReorder({
      orderedViews: toViews({
        'workspace-1': 0,
        'private-1': 3,
        'workspace-2': 5,
        'private-2': 7,
      }),
      sectionViews: toViews({ 'private-1': 3, 'private-2': 7 }),
      fromIndex: 1,
      toIndex: 0,
    });

    expect(positionByViewId).toEqual({ 'private-2': 3, 'private-1': 7 });
  });

  it('should rank every view when the section views share a position', () => {
    const positionByViewId = computeViewPositionsAfterReorder({
      orderedViews: toViews({
        'workspace-1': 0,
        'app-1': 0,
        'workspace-2': 1,
        'app-2': 0,
      }),
      sectionViews: toViews({ 'app-1': 0, 'app-2': 0 }),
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

  it('should keep a tied section after the views placed before it', () => {
    const positionByViewId = computeViewPositionsAfterReorder({
      orderedViews: toViews({
        'workspace-1': 0,
        'workspace-2': 1,
        'app-1': 2,
        'app-2': 2,
      }),
      sectionViews: toViews({ 'app-1': 2, 'app-2': 2 }),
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
