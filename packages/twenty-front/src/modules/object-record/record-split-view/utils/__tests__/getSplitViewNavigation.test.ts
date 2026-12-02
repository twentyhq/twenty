import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

const COMPANY_LIST = {
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = { pathname: '/object/company/a', search: '', hash: '' };
const PERSON_RECORD = { pathname: '/object/person/b', search: '', hash: '' };
const DEAL_RECORD = { pathname: '/object/opportunity/c', search: '', hash: '' };
const INITIAL_LIST_PATH = '/objects/companies?viewId=all';

describe('getSplitViewNavigation', () => {
  it.each([
    {
      title: 'opens a pane 1 click in pane 2 and restarts its trail',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: { secondPaneTrail: ['/object/person/x'] },
      destinationLocation: PERSON_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/objects/companies/split/object/person/b?viewId=all',
        destinationPane: 'second',
        splitViewHistoryState: { secondPaneTrail: [] },
      },
    },
    {
      title: 'moves pane 2 into pane 1 when pane 1 is a list',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: { secondPaneTrail: [] },
      destinationLocation: PERSON_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/object/company/a/split/object/person/b',
        destinationPane: 'second',
        splitViewHistoryState: {
          initialListPath: INITIAL_LIST_PATH,
          secondPaneTrail: [],
        },
      },
    },
    {
      title: 'keeps a pane 2 click in pane 2 when pane 1 is a record',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {
        initialListPath: INITIAL_LIST_PATH,
        secondPaneTrail: [],
      },
      destinationLocation: DEAL_RECORD,
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/object/company/a/split/object/opportunity/c',
        destinationPane: 'second',
        splitViewHistoryState: {
          initialListPath: INITIAL_LIST_PATH,
          secondPaneTrail: ['/object/person/b'],
        },
      },
    },
    {
      title: 'keeps previous and next in their pane',
      pane: 'second' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: { secondPaneTrail: ['/object/person/b'] },
      destinationLocation: { ...COMPANY_RECORD, pathname: '/object/company/d' },
      shouldStayInPane: true,
      expectedNavigation: {
        path: '/objects/companies/split/object/company/d?viewId=all',
        destinationPane: 'second',
        splitViewHistoryState: { secondPaneTrail: ['/object/person/b'] },
      },
    },
    {
      title: 'keeps a change of the same page in its pane',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_LIST,
        secondPaneLocation: COMPANY_RECORD,
      },
      splitViewHistoryState: { secondPaneTrail: [] },
      destinationLocation: { ...COMPANY_LIST, search: '?viewId=mine' },
      shouldStayInPane: false,
      expectedNavigation: {
        path: '/objects/companies/split/object/company/a?viewId=mine',
        destinationPane: 'first',
        splitViewHistoryState: { secondPaneTrail: [] },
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
