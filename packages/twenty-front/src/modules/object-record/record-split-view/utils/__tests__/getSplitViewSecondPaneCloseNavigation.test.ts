import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';

const COMPANY_LIST = {
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = { pathname: '/object/company/a', search: '', hash: '' };
const PERSON_RECORD = { pathname: '/object/person/b', search: '', hash: '' };

describe('getSplitViewSecondPaneCloseNavigation', () => {
  it.each([
    {
      title: 'brings back the initial list beside pane 1 after a shift',
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {
        initialListPath: '/objects/companies?viewId=all',
      },
      expected: {
        path: '/objects/companies/split/object/company/a?viewId=all',
        restoresList: true,
      },
    },
    {
      title: 'leaves a record in pane 1 alone without an initial list',
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {},
      expected: { path: '/object/company/a', restoresList: false },
    },
    {
      title: 'leaves a list in pane 1 alone',
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {
        initialListPath: '/objects/people',
      },
      expected: { path: '/objects/companies?viewId=all', restoresList: false },
    },
  ])('$title', ({ paneLocations, splitViewHistoryState, expected }) => {
    expect(
      getSplitViewSecondPaneCloseNavigation({
        paneLocations,
        splitViewHistoryState,
      }),
    ).toEqual(expected);
  });
});
