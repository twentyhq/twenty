import { resolveCurrentViewSnapshot } from '@/views/utils/resolveCurrentViewSnapshot';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';

const [currentView, otherView] = mockedViews;
const viewScope = {
  currentView,
  views: [currentView, otherView],
  reservedFieldMetadataId: 'channel',
};

describe('resolveCurrentViewSnapshot', () => {
  it('keeps the selected view and its scope together', () => {
    expect(
      resolveCurrentViewSnapshot({ viewId: currentView.id, viewScope }),
    ).toEqual({ currentView, viewScope });
  });

  it('rejects a stale scope even when it contains the requested view', () => {
    expect(
      resolveCurrentViewSnapshot({ viewId: otherView.id, viewScope }),
    ).toBeUndefined();
  });

  it('returns no snapshot when access to the scope is lost', () => {
    expect(
      resolveCurrentViewSnapshot({
        viewId: currentView.id,
        viewScope: undefined,
      }),
    ).toBeUndefined();
  });
});
