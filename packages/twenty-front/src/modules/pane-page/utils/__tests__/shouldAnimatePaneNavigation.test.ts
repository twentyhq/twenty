import { shouldAnimatePaneNavigation } from '@/pane-page/utils/shouldAnimatePaneNavigation';

const COMPANY_LIST = { first: 'companies', second: null };
const COMPANY_SPLIT_VIEW = { first: 'companies', second: 'acme' };

describe('shouldAnimatePaneNavigation', () => {
  it.each([
    {
      name: 'opening a record beside the list',
      currentPanePageIds: COMPANY_LIST,
      destinationPanePageIds: COMPANY_SPLIT_VIEW,
    },
    {
      name: 'closing the record',
      currentPanePageIds: COMPANY_SPLIT_VIEW,
      destinationPanePageIds: COMPANY_LIST,
    },
    {
      name: 'opening a linked record beside the promoted record',
      currentPanePageIds: COMPANY_SPLIT_VIEW,
      destinationPanePageIds: { first: 'acme', second: 'jane' },
    },
    {
      name: 'expanding the second pane to a full page',
      currentPanePageIds: COMPANY_SPLIT_VIEW,
      destinationPanePageIds: { first: 'acme', second: null },
    },
  ])('animates $name', (navigation) => {
    expect(shouldAnimatePaneNavigation(navigation)).toBe(true);
  });

  it.each([
    {
      name: 'replacing the record in the second pane',
      destinationPanePageIds: { first: 'companies', second: 'globex' },
    },
    {
      name: 'leaving split view for an unrelated page',
      destinationPanePageIds: { first: 'people', second: null },
    },
  ])('skips animation when $name', ({ destinationPanePageIds }) => {
    expect(
      shouldAnimatePaneNavigation({
        currentPanePageIds: COMPANY_SPLIT_VIEW,
        destinationPanePageIds,
      }),
    ).toBe(false);
  });
});
