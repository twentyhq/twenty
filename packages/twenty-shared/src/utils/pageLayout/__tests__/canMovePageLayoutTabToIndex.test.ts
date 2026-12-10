import { PageLayoutType } from '@/types';
import { canMovePageLayoutTabToIndex } from '@/utils/pageLayout/canMovePageLayoutTabToIndex';

describe('canMovePageLayoutTabToIndex', () => {
  const pinnedLayout = {
    pageLayoutType: PageLayoutType.RECORD_PAGE,
    isFirstTabPinned: true,
    activeTabCount: 2,
  };

  it('lets the first tab move out of the pinned slot', () => {
    expect(
      canMovePageLayoutTabToIndex({
        ...pinnedLayout,
        currentIndex: 0,
        targetIndex: 1,
      }),
    ).toBe(true);
  });

  it('keeps another tab from moving into the pinned slot', () => {
    expect(
      canMovePageLayoutTabToIndex({
        ...pinnedLayout,
        currentIndex: 1,
        targetIndex: 0,
      }),
    ).toBe(false);
  });
});
