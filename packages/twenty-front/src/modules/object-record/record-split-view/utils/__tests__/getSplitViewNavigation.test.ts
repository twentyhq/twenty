import 'cross-fetch/polyfill';
import { createMemoryRouter } from 'react-router-dom';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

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
const DEAL_RECORD = { pathname: '/object/opportunity/c', search: '', hash: '' };
const CALLER_STATE = { source: 'record-link' };
const INITIAL_LIST_HISTORY_STATE = {
  initialListPath: '/objects/companies?viewId=all',
};

describe('getSplitViewNavigation', () => {
  it('removes the previous record view when a link forwards its entry state', () => {
    const splitViewHistoryState = {
      parentViews: {
        second: {
          parentViewComponentId: 'company-list',
          parentViewObjectNameSingular: 'company',
          parentViewFilters: [],
          parentViewFilterGroups: [],
          parentViewSorts: [],
        },
      },
    };
    const state = { ...CALLER_STATE, splitView: splitViewHistoryState };
    const target = getSplitViewNavigation({
      pane: 'first',
      splitView: {
        paneLocations: {
          firstPaneLocation: COMPANY_LIST,
          secondPaneLocation: COMPANY_RECORD,
        },
        splitViewHistoryState,
      },
      state,
      to: '/object/company/another-company',
    });

    expect(target.state).toEqual(CALLER_STATE);
    expect(state.splitView).toEqual(splitViewHistoryState);
  });

  it.each([
    {
      title:
        'resolves a relative record link before deciding whether it belongs in the split',
      pane: 'first' as const,
      paneLocations: {
        firstPaneLocation: COMPANY_RECORD,
        secondPaneLocation: PERSON_RECORD,
      },
      splitViewHistoryState: {},
      to: '../../opportunity/c',
      shouldStayInPane: false,
      expectedNavigation: {
        to: '/object/company/a/split/object/opportunity/c',
        destinationPane: 'second',
        state: CALLER_STATE,
      },
    },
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

it('restores both parent lists and their filters across Back, Forward and Close', async () => {
  const companyList: RecordShowParentView = {
    parentViewComponentId: 'company-list',
    parentViewObjectNameSingular: 'company',
    parentViewFilterGroups: [],
    parentViewSorts: [],
    parentViewFilters: [
      {
        id: 'owners',
        fieldMetadataId: 'owner-id',
        type: FieldMetadataType.TEXT,
        operand: ViewFilterOperand.IS,
        label: 'Owner',
        value: 'alex',
        displayValue: 'Alex',
      },
    ],
  };
  const relatedCompanies = {
    ...companyList,
    parentViewComponentId: 'related-companies',
    parentViewFilters: [
      {
        ...companyList.parentViewFilters[0],
        value: 'sam',
        displayValue: 'Sam',
      },
    ],
  };
  const initialPathname = '/objects/companies/split/object/company/acme';
  const router = createMemoryRouter([{ path: '*' }], {
    initialEntries: [
      {
        pathname: initialPathname,
        search: '?viewId=customers',
        state: { splitView: { parentViews: { second: companyList } } },
      },
    ],
  });
  const readRoute = () => {
    const { location } = router.state;
    const paneLocations = getSplitViewPaneLocations(location);
    assertIsDefinedOrThrow(paneLocations);
    return {
      paneLocations,
      splitViewHistoryState: getSplitViewHistoryState(location.state),
    };
  };

  try {
    const related = getSplitViewNavigation({
      pane: 'second',
      splitView: readRoute(),
      to: '/object/company/globex',
      parentView: relatedCompanies,
    });
    await router.navigate(related.to, { state: related.state });
    expect(router.state.location.pathname).toBe(
      '/object/company/acme/split/object/company/globex',
    );
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      first: companyList,
      second: relatedCompanies,
    });

    await router.navigate(-1);
    expect(router.state.location.pathname).toBe(initialPathname);
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      second: companyList,
    });
    await router.navigate(1);
    expect(readRoute().splitViewHistoryState.parentViews?.second).toEqual(
      relatedCompanies,
    );

    const unrelated = getSplitViewNavigation({
      pane: 'second',
      splitView: readRoute(),
      to: '/object/company/initech',
    });
    await router.navigate(unrelated.to, { state: unrelated.state });
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      first: companyList,
    });
    await router.navigate(-1);

    const close = getSplitViewSecondPaneCloseNavigation(readRoute());
    await router.navigate(close.path, { state: close.state });
    expect(router.state.location).toMatchObject({
      pathname: initialPathname,
      search: '?viewId=customers',
    });
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      second: companyList,
    });
  } finally {
    router.dispose();
  }
});
