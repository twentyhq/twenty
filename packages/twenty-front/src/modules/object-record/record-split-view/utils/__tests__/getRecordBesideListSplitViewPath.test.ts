import { getRecordBesideListSplitViewPath } from '@/object-record/record-split-view/utils/getRecordBesideListSplitViewPath';

const record = {
  objectMetadataItem: { nameSingular: 'person', namePlural: 'people' },
  objectRecordId: 'a',
};
const splitPath = '/objects/people/split/object/person/a';

it('keeps global parameters on the main URL, scopes record parameters and discards split-only input', () => {
  const path = getRecordBesideListSplitViewPath({
    ...record,
    recordLocation: {
      search:
        '?panel=tasks&returnToPath=home&viewId=team&source=a&source=b&split.stale=x&splitHash=old',
      hash: '#activity',
    },
  });
  expect(path).toBe(
    splitPath +
      '?panel=tasks&returnToPath=home&viewId=team&split.viewId=team&split.source=a&split.source=b&splitHash=activity',
  );
});

it.each([
  ['my team', '?viewId=my+team'],
  ['', ''],
  [null, ''],
  [undefined, ''],
] as const)('opens a list row with view %s', (listViewId, search) => {
  expect(getRecordBesideListSplitViewPath({ ...record, listViewId })).toBe(
    splitPath + search,
  );
});
