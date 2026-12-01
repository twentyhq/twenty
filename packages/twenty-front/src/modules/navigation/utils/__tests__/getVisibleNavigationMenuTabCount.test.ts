import { getVisibleNavigationMenuTabCount } from '@/navigation/utils/getVisibleNavigationMenuTabCount';

const layout = { itemWidth: 32, gap: 2, fixedItemCount: 2 };

describe('getVisibleNavigationMenuTabCount', () => {
  it('shows every tab when they all fit', () => {
    expect(
      getVisibleNavigationMenuTabCount({
        ...layout,
        availableWidth: 32 * 5 + 2 * 4,
        navigationMenuTabCount: 3,
      }),
    ).toBe(3);
  });

  it('keeps a slot for the More button once tabs overflow', () => {
    expect(
      getVisibleNavigationMenuTabCount({
        ...layout,
        availableWidth: 32 * 5 + 2 * 4,
        navigationMenuTabCount: 4,
      }),
    ).toBe(2);
  });

  it('never returns a negative count', () => {
    expect(
      getVisibleNavigationMenuTabCount({
        ...layout,
        availableWidth: 40,
        navigationMenuTabCount: 4,
      }),
    ).toBe(0);
  });
});
