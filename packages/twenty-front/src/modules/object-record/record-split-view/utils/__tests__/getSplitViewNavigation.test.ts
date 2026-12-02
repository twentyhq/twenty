import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

const COMPANY_LIST = {
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = { pathname: '/object/company/a', search: '', hash: '' };
const PERSON_RECORD = { pathname: '/object/person/b', search: '', hash: '' };
const DEAL_RECORD = { pathname: '/object/opportunity/c', search: '', hash: '' };
const CALLER_STATE = { source: 'record-link' };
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
      to: '/object/person/b',
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/objects/companies/split/object/person/b?viewId=all',
        destinationPane: 'second',
        movesSecondPaneRecordToFirst: false,
        state: CALLER_STATE,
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
      to: PERSON_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/object/company/a/split/object/person/b',
        destinationPane: 'second',
        movesSecondPaneRecordToFirst: true,
        state: { ...CALLER_STATE, splitView: INITIAL_LIST_HISTORY_STATE },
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
      to: DEAL_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/object/company/a/split/object/opportunity/c',
        destinationPane: 'second',
        movesSecondPaneRecordToFirst: false,
        state: { ...CALLER_STATE, splitView: INITIAL_LIST_HISTORY_STATE },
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
      to: { ...COMPANY_RECORD, pathname: '/object/company/d' },
      shouldStayInPane: true,
      expectedNavigation: {
        to: '/objects/companies/split/object/company/d?viewId=all',
        destinationPane: 'second',
        movesSecondPaneRecordToFirst: false,
        state: CALLER_STATE,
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
      to: { ...COMPANY_LIST, search: '?viewId=mine' },
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/objects/companies/split/object/company/a?viewId=mine',
        destinationPane: 'first',
        movesSecondPaneRecordToFirst: false,
        state: CALLER_STATE,
      },
    },
    {
      title:
        'keeps the second pane view and saved list when pane 1 replaces its query',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: { ...COMPANY_LIST, search: '?viewId=second' },
      },
      splitViewHistoryState: INITIAL_LIST_HISTORY_STATE,
      to: '?viewId=mine',
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/object/company/a/split/objects/companies?viewId=mine&split.viewId=second',
        destinationPane: 'first',
        movesSecondPaneRecordToFirst: false,
        state: { ...CALLER_STATE, splitView: INITIAL_LIST_HISTORY_STATE },
      },
    },
    {
      title:
        'leaves split view for other routes and preserves the caller state',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: INITIAL_LIST_HISTORY_STATE,
      to: { pathname: '/settings/profile', hash: '#preferences' },
      shouldStayInPane: false,
      expectedNavigation: {
        to: { pathname: '/settings/profile', hash: '#preferences' },
        destinationPane: null,
        movesSecondPaneRecordToFirst: false,
        state: CALLER_STATE,
      },
    },
  ])(
    '$title',
    ({
      pane,
      paneLocations,
      splitViewHistoryState,
      to,
      shouldStayInPane,
      expectedNavigation,
    }) => {
      expect(
        getSplitViewNavigation({
          pane,
          splitView: { paneLocations, splitViewHistoryState },
          state: CALLER_STATE,
          to,
          shouldStayInPane,
        }),
      ).toEqual(expectedNavigation);
    },
  );
});
