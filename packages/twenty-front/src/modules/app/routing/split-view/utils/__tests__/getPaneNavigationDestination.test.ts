import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';

const SPLIT_VIEW_LOCATION = {
  pathname: '/objects/companies/split/object/company/acme',
  search: '?viewId=customers&split.query.tab=notes',
  hash: '',
};

describe('getPaneNavigationDestination', () => {
  it('applies the pane rules to a navigation started in a pane', () => {
    expect(
      getPaneNavigationDestination({
        currentLocation: SPLIT_VIEW_LOCATION,
        to: '/object/person/jane',
        sourcePanePosition: 'second',
        shouldStayInPane: undefined,
      }),
    ).toBe('/object/company/acme/split/object/person/jane?tab=notes');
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
          currentLocation,
          to: '/settings/profile',
          sourcePanePosition: 'first',
          shouldStayInPane: undefined,
        }),
      ).toBe('/settings/profile');
    },
  );
});
