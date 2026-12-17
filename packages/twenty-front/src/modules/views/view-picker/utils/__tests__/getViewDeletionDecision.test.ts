import { getViewDeletionDecision } from '@/views/view-picker/utils/getViewDeletionDecision';

const currentView = { id: 'current' };
const otherView = { id: 'other' };
const selection = { viewId: currentView.id, currentView };

describe('getViewDeletionDecision', () => {
  it('blocks deletion of a missing or last view', () => {
    expect(
      getViewDeletionDecision({ ...selection, views: [otherView] }).status,
    ).toBe('stale');
    expect(
      getViewDeletionDecision({ ...selection, views: [currentView] }).status,
    ).toBe('last-view');
  });

  it('navigates only when deleting the active view and prefers its fallback', () => {
    const views = [currentView, otherView, { id: 'open' }];
    const picker = { ...selection, views, fallbackViewId: 'open' };

    expect(getViewDeletionDecision(picker)).toEqual({
      status: 'allowed',
      nextViewId: 'open',
    });
    expect(
      getViewDeletionDecision({ ...picker, viewId: otherView.id }),
    ).toEqual({ status: 'allowed', nextViewId: undefined });
    expect(getViewDeletionDecision({ ...selection, views })).toEqual({
      status: 'allowed',
      nextViewId: otherView.id,
    });
  });
});
