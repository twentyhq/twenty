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
          type: 'list',
          objectNamePlural: 'companies',
          pathname: '/objects/companies',
          search: '?viewId=first-view',
          hash: '',
        },
        secondPaneLocation: {
          type: 'record',
          objectNameSingular: 'company',
          objectRecordId: 'record-id',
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
          type: 'list',
          objectNamePlural: 'companies',
          pathname: '/objects/companies',
          search: '?viewId=first-view',
          hash: '',
        },
        secondPaneLocation: {
          type: 'list',
          objectNamePlural: 'people',
          pathname: '/objects/people',
          search: '?viewId=second-view',
          hash: '',
        },
      },
    ],
    [
      'two records',
      '/object/company/first-id/split/object/person/second-id',
      '?splitHash=activity',
      '#timeline',
      {
        firstPaneLocation: {
          type: 'record',
          objectNameSingular: 'company',
          objectRecordId: 'first-id',
          pathname: '/object/company/first-id',
          search: '',
          hash: '#timeline',
        },
        secondPaneLocation: {
          type: 'record',
          objectNameSingular: 'person',
          objectRecordId: 'second-id',
          pathname: '/object/person/second-id',
          search: '',
          hash: '#activity',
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
  it('keeps pane two parameters when pane one edits the combined search', () => {
    const path = getSplitViewPath({
      firstPaneLocation: {
        pathname: '/objects/companies',
        search:
          '?viewId=new&split.viewId=stale&splitHash=stale&filter=a&filter=b',
        hash: '#list',
      },
      secondPaneLocation: {
        pathname: '/objects/people',
        search: '?viewId=people&filter=c&filter=d',
        hash: '',
      },
    });

    expect(path).toBe(
      '/objects/companies/split/objects/people?viewId=new&filter=a&filter=b&split.viewId=people&split.filter=c&split.filter=d#list',
    );
  });

  it('preserves escaped path segments across a split URL round trip', () => {
    const pathname = '/object/company/a%20b/split/object/person/c%2Fd';
    const panes = getSplitViewPaneLocations({ pathname, search: '', hash: '' });
    expect(panes?.firstPaneLocation).toMatchObject({ objectRecordId: 'a b' });
    expect(panes?.secondPaneLocation).toMatchObject({ objectRecordId: 'c/d' });
    expect(panes && getSplitViewPath(panes)).toBe(pathname);
  });

  it('refuses to build a split URL that cannot be opened in pane two', () => {
    expect(
      getSplitViewPath({
        firstPaneLocation: {
          pathname: '/objects/people',
          search: '',
          hash: '',
        },
        secondPaneLocation: {
          pathname: '/settings/profile',
          search: '',
          hash: '',
        },
      }),
    ).toBeNull();
  });
});
