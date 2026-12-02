import { getSplitViewSecondPaneClosePath } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneClosePath';

const COMPANY_LIST = {
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = { pathname: '/object/company/a', search: '', hash: '' };
const PERSON_RECORD = { pathname: '/object/person/b', search: '', hash: '' };

describe('getSplitViewSecondPaneClosePath', () => {
  it.each([
    {
      title: 'brings back the initial list beside pane 1 after a shift',
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {
        initialListPath: '/objects/companies?viewId=all',
        secondPaneTrail: [],
      },
      expectedPath: '/objects/companies/split/object/company/a?viewId=all',
    },
    {
      title: 'leaves a record in pane 1 alone without an initial list',
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: { secondPaneTrail: [] },
      expectedPath: '/object/company/a',
    },
    {
      title: 'leaves a list in pane 1 alone',
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {
        initialListPath: '/objects/people',
        secondPaneTrail: [],
      },
      expectedPath: '/objects/companies?viewId=all',
    },
  ])('$title', ({ paneLocations, splitViewHistoryState, expectedPath }) => {
    expect(
      getSplitViewSecondPaneClosePath({ paneLocations, splitViewHistoryState }),
    ).toBe(expectedPath);
  });
});
