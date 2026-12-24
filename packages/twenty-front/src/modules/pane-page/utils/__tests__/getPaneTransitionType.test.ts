import { getPaneTransitionType } from '@/pane-page/utils/getPaneTransitionType';

const COMPANY_LIST = { first: 'companies', second: null };
const COMPANY_SPLIT_VIEW = { first: 'companies', second: 'acme' };

describe('getPaneTransitionType', () => {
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
  ])('toggles split view when $name', (navigation) => {
    expect(getPaneTransitionType(navigation)).toBe('toggle');
  });

  it.each([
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
  ])('promotes the second pane when $name', (navigation) => {
    expect(getPaneTransitionType(navigation)).toBe('promote');
  });

  it('restores the list beside the original record when closing a related record', () => {
    expect(
      getPaneTransitionType({
        currentPanePageIds: { first: 'acme', second: 'jane' },
        destinationPanePageIds: COMPANY_SPLIT_VIEW,
      }),
    ).toBe('restore');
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
      getPaneTransitionType({
        currentPanePageIds: COMPANY_SPLIT_VIEW,
        destinationPanePageIds,
      }),
    ).toBeNull();
  });
});
