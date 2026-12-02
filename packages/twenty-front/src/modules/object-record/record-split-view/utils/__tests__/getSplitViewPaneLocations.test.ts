import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

describe('getSplitViewPaneLocations', () => {
  it.each([
    [
      'a list beside a record',
      '/objects/companies/split/object/company/record-id',
      '?viewId=first-view',
      '',
      {
        firstPaneLocation: {
          pathname: '/objects/companies',
          search: '?viewId=first-view',
          hash: '',
        },
        secondPaneLocation: {
          pathname: '/object/company/record-id',
          search: '',
          hash: '',
        },
      },
    ],
    [
      'two lists',
      '/objects/companies/split/objects/people',
      '?viewId=first-view&split.viewId=second-view',
      '',
      {
        firstPaneLocation: {
          pathname: '/objects/companies',
          search: '?viewId=first-view',
          hash: '',
        },
        secondPaneLocation: {
          pathname: '/objects/people',
          search: '?viewId=second-view',
          hash: '',
        },
      },
    ],
    [
      'two records',
      '/object/company/first-id/split/object/person/second-id',
      '',
      '#timeline',
      {
        firstPaneLocation: {
          pathname: '/object/company/first-id',
          search: '',
          hash: '#timeline',
        },
        secondPaneLocation: {
          pathname: '/object/person/second-id',
          search: '',
          hash: '',
        },
      },
    ],
  ])(
    'reads the panes of %s',
    (_, pathname, search, hash, expectedPaneLocations) => {
      const paneLocations = getSplitViewPaneLocations({
        pathname,
        search,
        hash,
      });

      expect(paneLocations).toEqual(expectedPaneLocations);
      expect(getSplitViewPath(expectedPaneLocations)).toBe(
        `${pathname}${search}${hash}`,
      );
    },
  );

  it.each([
    ['a list page', '/objects/companies'],
    [
      'a second pane that is not a list or a record',
      '/objects/companies/split/settings/profile',
    ],
  ])('has no panes on %s', (_, pathname) => {
    expect(
      getSplitViewPaneLocations({ pathname, search: '', hash: '' }),
    ).toBeNull();
  });
});
