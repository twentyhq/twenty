import { getReorderedNavigationMenuTabPositions } from '@/navigation-menu-item/common/utils/getReorderedNavigationMenuTabPositions';

const tabs = [
  { id: 'sales', position: 2 },
  { id: 'support', position: 5 },
  { id: 'ops', position: 9 },
];

describe('getReorderedNavigationMenuTabPositions', () => {
  it('moves a tab before another and reuses the existing positions', () => {
    expect(
      getReorderedNavigationMenuTabPositions({
        tabs,
        tabId: 'ops',
        beforeTabId: 'sales',
      }),
    ).toEqual(
      new Map([
        ['ops', 2],
        ['sales', 5],
        ['support', 9],
      ]),
    );
  });

  it('moves a tab to the end when there is no tab to insert before', () => {
    expect(
      getReorderedNavigationMenuTabPositions({
        tabs,
        tabId: 'sales',
        beforeTabId: null,
      }),
    ).toEqual(
      new Map([
        ['support', 2],
        ['ops', 5],
        ['sales', 9],
      ]),
    );
  });

  it('changes nothing when a tab is dropped before itself', () => {
    expect(
      getReorderedNavigationMenuTabPositions({
        tabs,
        tabId: 'support',
        beforeTabId: 'support',
      }),
    ).toEqual(new Map());
  });
});
