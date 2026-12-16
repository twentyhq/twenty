import { getNavigationDrawerTabCells } from '@/navigation/animation/utils/getNavigationDrawerTabCells';

const renderSwitcher = (html: string) => {
  const switcher = document.createElement('div');

  switcher.innerHTML = html;

  return switcher;
};

describe('getNavigationDrawerTabCells', () => {
  it('should return one cell per tab, whether the tab is the cell or wrapped in it', () => {
    const switcher = renderSwitcher(`
      <button data-navigation-drawer-tab-key="home"></button>
      <div><span><button data-navigation-drawer-tab-key="tab-1"></button></span></div>
    `);

    expect(getNavigationDrawerTabCells(switcher)).toEqual([
      {
        tabKey: 'home',
        element: switcher.children[0],
        isDragPlaceholder: false,
      },
      {
        tabKey: 'tab-1',
        element: switcher.children[1],
        isDragPlaceholder: false,
      },
    ]);
  });

  it('should ignore children that hold no tab', () => {
    const switcher = renderSwitcher(`
      <div></div>
      <button data-navigation-drawer-tab-key="home"></button>
    `);

    expect(
      getNavigationDrawerTabCells(switcher).map(({ tabKey }) => tabKey),
    ).toEqual(['home']);
  });

  it('should keep the placeholder of a lifted tab and drop the lifted tab itself', () => {
    const switcher = renderSwitcher(`
      <div data-dnd-dragging="true"><button data-navigation-drawer-tab-key="tab-1"></button></div>
      <div data-dnd-placeholder="clone"><button data-navigation-drawer-tab-key="tab-1"></button></div>
    `);

    expect(getNavigationDrawerTabCells(switcher)).toEqual([
      {
        tabKey: 'tab-1',
        element: switcher.children[1],
        isDragPlaceholder: true,
      },
    ]);
  });
});
