import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';

const COMPANY_LIST = {
  type: 'list' as const,
  objectNamePlural: 'companies',
  pathname: '/objects/companies',
  search: '?viewId=all',
  hash: '',
};
const COMPANY_RECORD = {
  type: 'record' as const,
  objectNameSingular: 'company',
  objectRecordId: 'a',
  pathname: '/object/company/a',
  search: '',
  hash: '',
};
const PERSON_RECORD = {
  type: 'record' as const,
  objectNameSingular: 'person',
  objectRecordId: 'b',
  pathname: '/object/person/b',
  search: '',
  hash: '',
};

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
        state: undefined,
      },
    },
    {
      title: 'leaves a record in pane 1 alone without an initial list',
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {},
      expected: {
        path: '/object/company/a',
        state: { splitView: { standaloneRecordPathname: '/object/company/a' } },
      },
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
      expected: { path: '/objects/companies?viewId=all', state: undefined },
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
