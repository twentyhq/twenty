import { getRecordIndexObjectNamePluralFromPathname } from '@/app/utils/getRecordIndexObjectNamePluralFromPathname';

describe('getRecordIndexObjectNamePluralFromPathname', () => {
  it.each([
    ['the record index', '/objects/companies', 'companies'],
    [
      'a split view with the list first',
      '/objects/companies/split/object/company/record-id',
      'companies',
    ],
    [
      'a split view with the record first',
      '/object/company/record-id/split/objects/companies',
      undefined,
    ],
    ['a record show page', '/object/company/record-id', undefined],
    ['an unrelated page', '/settings/profile', undefined],
  ])('reads the object of %s', (_, pathname, expected) => {
    expect(getRecordIndexObjectNamePluralFromPathname(pathname)).toBe(expected);
  });
});
