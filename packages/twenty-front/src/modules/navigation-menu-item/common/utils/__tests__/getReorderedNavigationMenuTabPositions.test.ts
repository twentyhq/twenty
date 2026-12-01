import { getReorderedNavigationMenuTabPositions } from '@/navigation-menu-item/common/utils/getReorderedNavigationMenuTabPositions';

const tabs = [
  { id: 'sales', position: 2 },
  { id: 'support', position: 5 },
  { id: 'ops', position: 9 },
];

describe('getReorderedNavigationMenuTabPositions', () => {
  it('moves a tab forward and hands it the slot it lands on', () => {
    expect(
      getReorderedNavigationMenuTabPositions({
        tabs,
        fromIndex: 0,
        toIndex: 2,
      }),
    ).toEqual(
      new Map([
        ['support', 2],
        ['ops', 5],
        ['sales', 9],
      ]),
    );
  });

  it('moves a tab backward', () => {
    expect(
      getReorderedNavigationMenuTabPositions({
        tabs,
        fromIndex: 2,
        toIndex: 0,
      }),
    ).toEqual(
      new Map([
        ['ops', 2],
        ['sales', 5],
        ['support', 9],
      ]),
    );
  });
});
