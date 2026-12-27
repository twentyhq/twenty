import { getPushedOutPanePosition } from '@/pane-page/utils/getPushedOutPanePosition';

describe('getPushedOutPanePosition', () => {
  it('pushes out the pane the side panel was not opened from', () => {
    expect(
      getPushedOutPanePosition({
        isSplitViewDisplayed: true,
        isSidePanelOpened: true,
        focusedPanePosition: 'first',
      }),
    ).toBe('second');
    expect(
      getPushedOutPanePosition({
        isSplitViewDisplayed: true,
        isSidePanelOpened: true,
        focusedPanePosition: 'second',
      }),
    ).toBe('first');
  });

  it('keeps both panes while the side panel is closed', () => {
    expect(
      getPushedOutPanePosition({
        isSplitViewDisplayed: true,
        isSidePanelOpened: false,
        focusedPanePosition: 'second',
      }),
    ).toBeNull();
  });

  it('keeps a single pane in place', () => {
    expect(
      getPushedOutPanePosition({
        isSplitViewDisplayed: false,
        isSidePanelOpened: true,
        focusedPanePosition: 'first',
      }),
    ).toBeNull();
  });
});
