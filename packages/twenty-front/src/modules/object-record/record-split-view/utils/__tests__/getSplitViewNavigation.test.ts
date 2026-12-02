import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

const COMPANY_LIST = {
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = { pathname: '/object/company/a', search: '', hash: '' };
const PERSON_RECORD = { pathname: '/object/person/b', search: '', hash: '' };
const DEAL_RECORD = { pathname: '/object/opportunity/c', search: '', hash: '' };
const INITIAL_LIST_HISTORY_STATE = {
  initialListPath: '/objects/companies?viewId=all',
};

describe('getSplitViewNavigation', () => {
  it.each([
    {
      title: 'opens a pane 1 click in pane 2',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {},
      destinationLocation: PERSON_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/objects/companies/split/object/person/b?viewId=all',
        destinationPane: 'second',
        splitViewHistoryState: {},
      },
    },
    {
      title: 'moves pane 2 into pane 1 when pane 1 is a list',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {},
      destinationLocation: PERSON_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/object/company/a/split/object/person/b',
        destinationPane: 'second',
        splitViewHistoryState: INITIAL_LIST_HISTORY_STATE,
      },
    },
    {
      title: 'keeps a pane 2 click in pane 2 when pane 1 is a record',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: INITIAL_LIST_HISTORY_STATE,
      destinationLocation: DEAL_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/object/company/a/split/object/opportunity/c',
        destinationPane: 'second',
        splitViewHistoryState: INITIAL_LIST_HISTORY_STATE,
      },
    },
    {
      title: 'keeps previous and next in their pane',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {},
      destinationLocation: { ...COMPANY_RECORD, pathname: '/object/company/d' },
      shouldStayInPane: true,
      expectedNavigation: {
        path: '/objects/companies/split/object/company/d?viewId=all',
        destinationPane: 'second',
        splitViewHistoryState: {},
      },
    },
    {
      title: 'keeps a change of the same page in its pane',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: {},
      destinationLocation: { ...COMPANY_LIST, search: '?viewId=mine' },
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/objects/companies/split/object/company/a?viewId=mine',
        destinationPane: 'first',
        splitViewHistoryState: {},
      },
    },
  ])(
    '$title',
    ({
      pane,
      paneLocations,
      splitViewHistoryState,
      destinationLocation,
      shouldStayInPane,
      expectedNavigation,
    }) => {
      expect(
        getSplitViewNavigation({
          pane,
          paneLocations,
          splitViewHistoryState,
          destinationLocation,
          shouldStayInPane,
        }),
      ).toEqual(expectedNavigation);
    },
  );
});
