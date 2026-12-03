import { getPanePagePointers } from '@/pane-page/utils/getPanePagePointers';

describe('getPanePagePointers', () => {
  it('should point main to the focused pane', () => {
    expect(
      getPanePagePointers({
        panePageInstanceIds: { first: 'page-1', second: 'page-2' },
        focusedPanePosition: 'second',
      }),
    ).toEqual({ first: 'page-1', second: 'page-2', main: 'page-2' });
  });

  it('should point main to the first pane when the focused pane is empty', () => {
    expect(
      getPanePagePointers({
        panePageInstanceIds: { first: 'page-1', second: null },
        focusedPanePosition: 'second',
      }),
    ).toEqual({ first: 'page-1', second: null, main: 'page-1' });
  });
});
