import { getDestinationPanePageIds } from '@/pane-page/utils/getDestinationPanePageIds';

const NEW_PANE_PAGE_IDS = { first: 'new-first', second: 'new-second' };

const SPLIT_VIEW_ENTRY = {
  pathname: '/objects/companies/split/object/company/acme',
  panePageIds: { first: 'list', second: 'acme' },
};

describe('getDestinationPanePageIds', () => {
  it('uses the initial page for the first location', () => {
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: undefined,
        destinationPathname: '/objects/companies/split/object/company/acme',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'initial-pane-page', second: 'new-second' });
  });

  it('keeps the page of a pane whose pathname does not change', () => {
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: SPLIT_VIEW_ENTRY,
        destinationPathname: '/objects/companies/split/object/company/globex',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'list', second: 'new-second' });
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: SPLIT_VIEW_ENTRY,
        destinationPathname: '/objects/people/split/object/company/acme',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'new-first', second: 'acme' });
  });

  it.each([
    {
      destinationPathname: '/object/company/acme/split/object/person/jane',
      panePageIds: { first: 'acme', second: 'new-second' },
    },
    {
      destinationPathname: '/object/company/acme',
      panePageIds: { first: 'acme', second: null },
    },
  ])(
    'keeps the id of the second pane page that moves to the first pane of $destinationPathname',
    ({ destinationPathname, panePageIds }) => {
      expect(
        getDestinationPanePageIds({
          currentPanePageHistoryEntry: SPLIT_VIEW_ENTRY,
          destinationPathname,
          newPanePageIds: NEW_PANE_PAGE_IDS,
        }),
      ).toEqual(panePageIds);
    },
  );

  it('keeps the id of the first pane page that moves to the second pane', () => {
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: {
          pathname: '/object/company/acme',
          panePageIds: { first: 'acme', second: null },
        },
        destinationPathname: '/objects/companies/split/object/company/acme',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'new-first', second: 'acme' });
  });

  it('gives a new page to the same record opened in the other pane', () => {
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: {
          pathname: '/object/company/acme/split/object/person/jane',
          panePageIds: { first: 'acme', second: 'jane' },
        },
        destinationPathname: '/object/company/acme/split/object/company/acme',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'acme', second: 'new-second' });
  });

  it('drops the second pane page when the destination has one pane', () => {
    expect(
      getDestinationPanePageIds({
        currentPanePageHistoryEntry: SPLIT_VIEW_ENTRY,
        destinationPathname: '/objects/companies',
        newPanePageIds: NEW_PANE_PAGE_IDS,
      }),
    ).toEqual({ first: 'list', second: null });
  });
});
