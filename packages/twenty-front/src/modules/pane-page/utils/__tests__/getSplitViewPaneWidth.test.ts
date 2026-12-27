import { getSplitViewPaneWidth } from '@/pane-page/utils/getSplitViewPaneWidth';

describe('getSplitViewPaneWidth', () => {
  it('gives the first pane its saved width and the rest to the second', () => {
    const panes = { panesWidth: 1500, firstPaneWidth: 400 };

    expect(getSplitViewPaneWidth({ ...panes, panePosition: 'first' })).toBe(
      400,
    );
    expect(getSplitViewPaneWidth({ ...panes, panePosition: 'second' })).toBe(
      1100,
    );
  });

  it('splits the panes evenly without a saved width', () => {
    expect(
      getSplitViewPaneWidth({
        panePosition: 'second',
        panesWidth: 1500,
        firstPaneWidth: null,
      }),
    ).toBe(750);
  });

  it('keeps both panes at their minimum width', () => {
    expect(
      getSplitViewPaneWidth({
        panePosition: 'first',
        panesWidth: 1000,
        firstPaneWidth: 900,
      }),
    ).toBe(680);
    expect(
      getSplitViewPaneWidth({
        panePosition: 'first',
        panesWidth: 1000,
        firstPaneWidth: 100,
      }),
    ).toBe(320);
  });
});
