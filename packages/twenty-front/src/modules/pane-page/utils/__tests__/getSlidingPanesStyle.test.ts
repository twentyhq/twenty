import { getSlidingPanesStyle } from '@/pane-page/utils/getSlidingPanesStyle';

describe('getSlidingPanesStyle', () => {
  it('leaves the panes alone while no pane slides', () => {
    expect(
      getSlidingPanesStyle({
        splitViewSlidingPane: null,
        pushedOutPanePosition: null,
      }),
    ).toBeUndefined();
  });

  it('pulls a pushed out pane past its own edge at the width it had', () => {
    expect(
      getSlidingPanesStyle({
        splitViewSlidingPane: { position: 'first', width: 400 },
        pushedOutPanePosition: 'first',
      }),
    ).toEqual({
      gridTemplateColumns: '400px minmax(0, 1fr)',
      marginInlineStart: -400,
    });
    expect(
      getSlidingPanesStyle({
        splitViewSlidingPane: { position: 'second', width: 700 },
        pushedOutPanePosition: 'second',
      }),
    ).toEqual({
      gridTemplateColumns: 'minmax(0, 1fr) 700px',
      marginInlineEnd: -700,
    });
  });

  it('brings the pane back at the same width once it is no longer pushed out', () => {
    expect(
      getSlidingPanesStyle({
        splitViewSlidingPane: { position: 'second', width: 700 },
        pushedOutPanePosition: null,
      }),
    ).toEqual({
      gridTemplateColumns: 'minmax(0, 1fr) 700px',
      marginInlineEnd: 0,
    });
  });
});
