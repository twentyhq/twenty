import { AppPath } from 'twenty-shared/types';

import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

const SPLIT_VIEW_LOCATION = {
  pathname: '/objects/companies/split/object/company/acme',
  search: '?viewId=customers&split.query.tab=notes',
  hash: '',
};

describe('getPaneNavigationDestination', () => {
  it.each([
    {
      to: '/objects/companies',
      expectedPath: '/objects/companies?viewId=customers',
    },
    { to: '/objects/companies?viewId=prospects' },
    { to: '/objects/people?viewId=contacts' },
    {
      to: '/objects/people',
      currentLocation: {
        pathname: '/object/company/acme/split/object/person/jane',
        search: '',
        hash: '',
      },
    },
  ])(
    'closes the second pane when following an index link to $to',
    ({ to, expectedPath = to, currentLocation = SPLIT_VIEW_LOCATION }) => {
      expect(
        getPaneNavigationDestination({
          routeObjects,
          currentLocation,
          to,
          sourcePanePosition: 'second',
        }),
      ).toEqual({ to: expectedPath, destinationPanePosition: 'first' });
    },
  );

  it('keeps a view change within an index already in the second pane', () => {
    const pathname = '/object/company/acme/split/objects/people';

    expect(
      getPaneNavigationDestination({
        routeObjects,
        currentLocation: { pathname, search: '', hash: '' },
        to: { search: '?viewId=contacts' },
        sourcePanePosition: 'second',
      }),
    ).toEqual({
      to: `${pathname}?split.query.viewId=contacts`,
      destinationPanePosition: 'second',
    });
  });

  it('applies the pane rules to a navigation started in a pane', () => {
    expect(
      getPaneNavigationDestination({
        routeObjects,
        currentLocation: SPLIT_VIEW_LOCATION,
        to: '/object/person/jane',
        sourcePanePosition: 'second',
      }),
    ).toEqual({
      to: '/object/company/acme/split/object/person/jane?tab=notes',
      destinationPanePosition: 'second',
    });
  });

  it('keeps a navigation that stays in its pane beside the other page', () => {
    expect(
      getPaneNavigationDestination({
        routeObjects,
        currentLocation: SPLIT_VIEW_LOCATION,
        to: '/object/company/globex',
        sourcePanePosition: 'second',
        shouldStayInPane: true,
      }),
    ).toEqual({
      to: '/objects/companies/split/object/company/globex?viewId=customers',
      destinationPanePosition: 'second',
    });
  });

  it.each([
    {
      name: 'leaving the pane pages',
      currentLocation: SPLIT_VIEW_LOCATION,
    },
    {
      name: 'outside a split view',
      currentLocation: { pathname: '/objects/companies', search: '', hash: '' },
    },
  ])(
    'leaves the destination of a navigation $name as it is',
    ({ currentLocation }) => {
      expect(
        getPaneNavigationDestination({
          routeObjects,
          currentLocation,
          to: '/settings/profile',
          sourcePanePosition: 'first',
        }),
      ).toEqual({ to: '/settings/profile', destinationPanePosition: 'first' });
    },
  );
});
