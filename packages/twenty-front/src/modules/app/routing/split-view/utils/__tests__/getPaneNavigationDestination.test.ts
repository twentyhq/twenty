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
