import { getAdjacentRecordPath } from '@/object-record/record-show/utils/getAdjacentRecordPath';

it.each([
  { search: '?viewId=team', expected: '?viewId=team' },
  { search: '?viewId=', expected: '' },
])(
  'preserves the record tab and the selected view for "$search"',
  ({ search, expected }) => {
    expect(
      getAdjacentRecordPath({
        objectNameSingular: 'person',
        recordId: 'next',
        location: { search, hash: '#files' },
      }),
    ).toBe(`/object/person/next${expected}#files`);
  },
);
