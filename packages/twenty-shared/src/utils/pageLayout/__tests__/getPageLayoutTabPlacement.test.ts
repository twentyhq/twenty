import { PageLayoutType } from '@/types';
import { getPageLayoutTabPlacement } from '@/utils/pageLayout/getPageLayoutTabPlacement';

describe('getPageLayoutTabPlacement', () => {
  const tabs = ['overview', 'history'].map((id, position) => ({
    id,
    position,
    isActive: true,
  }));
  const pageLayout = {
    type: PageLayoutType.RECORD_PAGE,
    isFirstTabPinned: true,
    tabs,
  };

  it('lets the first tab move right and keeps the second tab from moving into the pinned slot', () => {
    expect(
      getPageLayoutTabPlacement({ pageLayout, tabId: 'overview' }),
    ).toMatchObject({ minIndex: 0, right: tabs[1], isPinned: true });
    expect(
      getPageLayoutTabPlacement({ pageLayout, tabId: 'history' }),
    ).toMatchObject({ minIndex: 1, left: undefined, isPinned: false });
  });
});
