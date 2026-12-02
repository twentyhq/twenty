import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { buildSplitViewPathWithObjectListInFirstPaneAndRecordInSecondPane } from '@/object-record/record-split-view/utils/buildSplitViewPathWithObjectListInFirstPaneAndRecordInSecondPane';
import { parseSplitViewPathIntoPaneLocations } from '@/object-record/record-split-view/utils/parseSplitViewPathIntoPaneLocations';
import { buildSplitViewPathFromPaneLocations } from '@/object-record/record-split-view/utils/buildSplitViewPathFromPaneLocations';

it('round trips a record link with escaped IDs, global parameters and pane-local filters and tabs', () => {
  const path = buildSplitViewPathWithObjectListInFirstPaneAndRecordInSecondPane(
    {
      objectMetadataItem: { nameSingular: 'company', namePlural: 'companies' },
      objectRecordId: 'a/b',
      recordLocation: {
        search: '?panel=tasks&filter=a&filter=b&split.stale=x',
        hash: '#activity',
      },
      listViewId: 'customers',
    },
  );
  assertIsDefinedOrThrow(path);
  const url = new URL(path, 'https://example.com');
  const panes = parseSplitViewPathIntoPaneLocations(url);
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

it('rejects a workspace settings page as a secondary record pane', () => {
  const url = new URL(
    'https://example.com/objects/people/split/settings/profile',
  );
  expect(parseSplitViewPathIntoPaneLocations(url)).toBeNull();
});
