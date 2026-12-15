import { AppPath } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';

const routeObjects = [
  { path: AppPath.RecordIndexPage },
  { path: AppPath.RecordShowPage },
];

it('rebuilds the same split-view URL from its list and record panes', () => {
  const path =
    '/objects/companies/split/object/company/a%2Fb?panel=tasks&viewId=customers&split.query.filter=a&split.query.filter=b&split.urlFragment=activity';
  const url = new URL(path, 'https://example.com');
  const panes = parseSplitViewPaneLocationsFromPath(url);
  expect(panes).toEqual({
    firstPaneLocation: {
      pathname: '/objects/companies',
      search: '?panel=tasks&viewId=customers',
      hash: '',
    },
    secondPaneLocation: {
      pathname: '/object/company/a%2Fb',
      search: '?filter=a&filter=b',
      hash: '#activity',
    },
  });
  assertIsDefinedOrThrow(panes);
  expect(buildSplitViewPathFromPaneLocations({ routeObjects, ...panes })).toBe(
    path,
  );
});

it('preserves pane query parameters with names similar to the fragment key', () => {
  const path = buildSplitViewPathFromPaneLocations({
    routeObjects,
    firstPaneLocation: {
      pathname: '/objects/companies',
      search: '?secondPaneUrlFragment=list-value',
      hash: '',
    },
    secondPaneLocation: {
      pathname: '/object/company/record-id',
      search: '?urlFragment=record-value&urlFragment=another-value',
      hash: '#activity',
    },
  });
  assertIsDefinedOrThrow(path);

  const url = new URL(path, 'https://example.com');
  expect(url.searchParams.get('split.urlFragment')).toBe('activity');
  expect(parseSplitViewPaneLocationsFromPath(url)).toMatchObject({
    firstPaneLocation: { search: '?secondPaneUrlFragment=list-value' },
    secondPaneLocation: {
      search: '?urlFragment=record-value&urlFragment=another-value',
      hash: '#activity',
    },
  });
});

it('does not build a split-view URL with a page that is not a list or a record', () => {
  expect(
    buildSplitViewPathFromPaneLocations({
      routeObjects,
      firstPaneLocation: { pathname: '/objects/people', search: '', hash: '' },
      secondPaneLocation: {
        pathname: '/settings/profile',
        search: '',
        hash: '',
      },
    }),
  ).toBeNull();
});
