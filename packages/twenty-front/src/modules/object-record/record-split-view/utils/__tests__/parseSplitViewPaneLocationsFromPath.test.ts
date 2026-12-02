import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { buildSplitViewPathWithListFirstAndRecordSecond } from '@/object-record/record-split-view/utils/buildSplitViewPathWithListFirstAndRecordSecond';
import { parseSplitViewPaneLocationsFromPath } from '@/object-record/record-split-view/utils/parseSplitViewPaneLocationsFromPath';
import { buildSplitViewPathFromPaneLocations } from '@/object-record/record-split-view/utils/buildSplitViewPathFromPaneLocations';

it('round trips a record link with escaped IDs, global parameters and pane-local filters and tabs', () => {
  const path = buildSplitViewPathWithListFirstAndRecordSecond({
    objectMetadataItem: { nameSingular: 'company', namePlural: 'companies' },
    objectRecordId: 'a/b',
    recordLocation: {
      search: '?panel=tasks&filter=a&filter=b&viewId=&split.stale=x',
      hash: '#activity',
    },
    listViewId: 'customers',
  });
  assertIsDefinedOrThrow(path);
  const url = new URL(path, 'https://example.com');
  const panes = parseSplitViewPaneLocationsFromPath(url);
  expect(panes).toEqual({
    firstPaneLocation: {
      type: 'list',
      objectNamePlural: 'companies',
      pathname: '/objects/companies',
      search: '?panel=tasks&viewId=customers',
      hash: '',
    },
    secondPaneLocation: {
      type: 'record',
      objectNameSingular: 'company',
      objectRecordId: 'a/b',
      pathname: '/object/company/a%2Fb',
      search: '?filter=a&filter=b',
      hash: '#activity',
    },
  });
  assertIsDefinedOrThrow(panes);
  expect(buildSplitViewPathFromPaneLocations(panes)).toBe(path);
});

it('preserves pane query parameters with names similar to the fragment key', () => {
  const path = buildSplitViewPathFromPaneLocations({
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

it('rejects a workspace settings page as a secondary record pane', () => {
  const url = new URL(
    'https://example.com/objects/people/split/settings/profile',
  );
  expect(parseSplitViewPaneLocationsFromPath(url)).toBeNull();
});
