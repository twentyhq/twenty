import 'jest-fetch-mock';
import { createMemoryRouter } from 'react-router-dom';
import {
  FieldMetadataType,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { getSplitViewCallerState } from '@/object-record/record-split-view/utils/getSplitViewCallerState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { getSplitViewSecondPaneCloseNavigation } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneCloseNavigation';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';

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
    const { location } = router.state;
    const paneLocations = parseSplitViewPaneLocationsFromPath(location);
    assertIsDefinedOrThrow(paneLocations);
    return {
      paneLocations: {
        ...paneLocations,
        firstPaneLocation: {
          ...paneLocations.firstPaneLocation,
          state: getSplitViewCallerState(location.state),
        },
      },
      splitViewHistoryState: getSplitViewHistoryState(location.state),
    };
  };

  const callerState = { source: 'company-link', splitView: false };

  try {
    const related = getSplitViewNavigation({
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
    const adjacent = getSplitViewNavigation({
      pane: 'second',
      splitView: readRoute(),
      to: '/object/company/another',
      shouldStayInPane: true,
      navigationId: 'pagination',
    });
    expect(
      getSplitViewHistoryState(adjacent.state).secondPaneRevealId,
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

    const close = getSplitViewSecondPaneCloseNavigation(readRoute());
    await router.navigate(close.path, { state: close.state });
    expect(router.state.location).toMatchObject({
      pathname: initialPathname,
      search: '?viewId=customers',
    });
    expect(readRoute().splitViewHistoryState.parentViews).toEqual({
      second: companyList,
    });
    expect(getSplitViewCallerState(close.state)).toEqual(callerState);
    expect(getSplitViewSecondPaneCloseNavigation(readRoute()).state).toEqual(
      callerState,
    );
    const unrelated = getSplitViewNavigation({
      pane: 'first',
      splitView: readRoute(),
      to: '/object/company/initech',
      state: router.state.location.state,
    });
    expect(getSplitViewHistoryState(unrelated.state)).toEqual({});
  } finally {
    router.dispose();
  }
});
