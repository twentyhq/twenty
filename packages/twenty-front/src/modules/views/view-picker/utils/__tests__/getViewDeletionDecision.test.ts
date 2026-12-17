import { getViewDeletionDecision } from '@/views/view-picker/utils/getViewDeletionDecision';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';

const [currentView, otherView, fallbackView] = mockedViews;
const viewScope = {
  currentView,
  views: [currentView, otherView, fallbackView],
  fallbackViewId: fallbackView.id,
  reservedFieldMetadataId: 'channel',
};
const selection = { viewId: currentView.id, currentViewId: currentView.id };

describe('getViewDeletionDecision', () => {
  it('blocks deletion after the active view or available views change', () => {
    for (const scope of [
      undefined,
      { ...viewScope, currentView: otherView },
      { ...viewScope, views: [otherView, fallbackView] },
    ]) {
      expect(
        getViewDeletionDecision({ ...selection, viewScope: scope }),
      ).toEqual({
        status: 'stale',
      });
    }
  });

  it('protects the last view in the scope', () => {
    expect(
      getViewDeletionDecision({
        ...selection,
        viewScope: { ...viewScope, views: [currentView] },
      }),
    ).toEqual({ status: 'last-view' });
  });

  it('uses the preferred fallback only when deleting the active view', () => {
    expect(getViewDeletionDecision({ ...selection, viewScope })).toEqual({
      status: 'allowed',
      nextViewId: fallbackView.id,
    });
    expect(
      getViewDeletionDecision({
        ...selection,
        viewId: otherView.id,
        viewScope,
      }),
    ).toEqual({ status: 'allowed', nextViewId: undefined });
  });

  it('uses the first remaining object view outside a scope', () => {
    expect(
      getViewDeletionDecision({
        ...selection,
        objectViews: [currentView, otherView],
      }),
    ).toEqual({ status: 'allowed', nextViewId: otherView.id });
  });
});
