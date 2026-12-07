import { getVisibleOverflowableItemCount } from '@/navigation/utils/getVisibleOverflowableItemCount';

const layout = { itemWidth: 32, gap: 2, fixedItemCount: 2 };

describe('getVisibleOverflowableItemCount', () => {
  it('shows every tab when they all fit', () => {
    expect(
      getVisibleOverflowableItemCount({
        ...layout,
        availableWidth: 32 * 5 + 2 * 4,
        overflowableItemCount: 3,
      }),
    ).toBe(3);
  });

  it('keeps a slot for the More button once tabs overflow', () => {
    expect(
      getVisibleOverflowableItemCount({
        ...layout,
        availableWidth: 32 * 5 + 2 * 4,
        overflowableItemCount: 4,
      }),
    ).toBe(2);
  });

  it('never returns a negative count', () => {
    expect(
      getVisibleOverflowableItemCount({
        ...layout,
        availableWidth: 40,
        overflowableItemCount: 4,
      }),
    ).toBe(0);
  });
});
