import { getNavigatedPanePageId } from '@/pane-page/utils/getNavigatedPanePageId';

describe('getNavigatedPanePageId', () => {
  it.each([
    {
      name: 'the second pane page when it is new',
      destinationPanePageIds: { first: 'list', second: 'globex' },
      navigatedPanePageId: 'globex',
    },
    {
      name: 'the first pane page when the second one is kept',
      destinationPanePageIds: { first: 'people', second: 'acme' },
      navigatedPanePageId: 'people',
    },
    {
      name: 'the first pane page when there is one pane',
      destinationPanePageIds: { first: 'people', second: null },
      navigatedPanePageId: 'people',
    },
  ])('returns $name', ({ destinationPanePageIds, navigatedPanePageId }) => {
    expect(
      getNavigatedPanePageId({
        currentPanePageIds: { first: 'list', second: 'acme' },
        destinationPanePageIds,
      }),
    ).toBe(navigatedPanePageId);
  });
});
