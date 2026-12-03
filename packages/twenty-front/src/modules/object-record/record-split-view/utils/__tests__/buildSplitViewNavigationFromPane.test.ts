import 'jest-fetch-mock';
import { createMemoryRouter } from 'react-router-dom';
import {
  FieldMetadataType,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { extractCallerStateFromSplitViewLocationState } from '@/object-record/record-split-view/utils/extractCallerStateFromSplitViewLocationState';
import { parseSplitViewHistoryStateFromLocationState } from '@/object-record/record-split-view/utils/parseSplitViewHistoryStateFromLocationState';
import { buildSplitViewNavigationForSecondPaneClose } from '@/object-record/record-split-view/utils/buildSplitViewNavigationForSecondPaneClose';
import { parseSplitViewRouteFromLocation } from '@/object-record/record-split-view/utils/parseSplitViewRouteFromLocation';
import { buildSplitViewNavigationFromPane } from '@/object-record/record-split-view/utils/buildSplitViewNavigationFromPane';

it('restores both parent lists and their filters across Back, Forward and Close', async () => {
  const companyList: RecordShowParentView = {
    parentViewComponentId: 'company-list',
    parentViewObjectNameSingular: 'company',
    parentViewFilterGroups: [],
    parentViewSorts: [
      {
        id: 'rank',
        fieldMetadataId: 'company-score',
        direction: ViewSortDirection.DESC,
        subFieldName: 'rank',
      },
    ],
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
        state: {
          splitView: {
            secondPaneRevealId: '',
            parentViews: {
              first: { ...companyList, parentViewFilters: [null] },
              second: companyList,
            },
          },
        },
      },
    ],
  });
  const readRoute = () => {
    const route = parseSplitViewRouteFromLocation(router.state.location);
    assertIsDefinedOrThrow(route);

    return route;
  };

  const callerState = { source: 'company-link', splitView: false };

  try {
    const related = buildSplitViewNavigationFromPane({
      pane: 'second',
      splitView: readRoute(),
      to: '/object/company/globex',
      state: callerState,
      navigationId: 'company-selected',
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

    expect(readRoute().splitViewHistoryState.secondPaneRevealId).toBe(
      'company-selected',
    );
    const adjacent = buildSplitViewNavigationFromPane({
      pane: 'second',
      splitView: readRoute(),
      to: '/object/company/another',
      shouldStayInPane: true,
      navigationId: 'pagination',
    });
    expect(
      parseSplitViewHistoryStateFromLocationState(adjacent.state)
        .secondPaneRevealId,
    ).toBeUndefined();

    await router.navigate(-1);
    expect(router.state.location.pathname).toBe(initialPathname);
    expect(
      readRoute().splitViewHistoryState.secondPaneRevealId,
    ).toBeUndefined();
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      second: companyList,
    });
    await router.navigate(1);
    expect(readRoute().splitViewHistoryState.parentViews?.second).toEqual(
      relatedCompanies,
    );

    const close = buildSplitViewNavigationForSecondPaneClose(readRoute());
    await router.navigate(close.path, { state: close.state });
    expect(router.state.location).toMatchObject({
      pathname: initialPathname,
      search: '?viewId=customers',
    });
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      second: companyList,
    });
    expect(extractCallerStateFromSplitViewLocationState(close.state)).toEqual(
      callerState,
    );
    expect(
      buildSplitViewNavigationForSecondPaneClose(readRoute()).state,
    ).toEqual(callerState);
    const unrelated = buildSplitViewNavigationFromPane({
      pane: 'first',
      splitView: readRoute(),
      to: '/object/company/initech',
      state: router.state.location.state,
    });
    expect(
      parseSplitViewHistoryStateFromLocationState(unrelated.state),
    ).toEqual({});
  } finally {
    router.dispose();
  }
});
