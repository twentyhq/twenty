import { getRecordIndexObjectNamePluralFromPathname } from '@/app/utils/getRecordIndexObjectNamePluralFromPathname';

describe('getRecordIndexObjectNamePluralFromPathname', () => {
  it.each([
    ['the record index', '/objects/companies', 'companies'],
    ['the split view', '/objects/companies/record-id', 'companies'],
    ['a record show page', '/object/company/record-id', undefined],
    ['an unrelated page', '/settings/profile', undefined],
  ])('reads the object of %s', (_, pathname, expected) => {
    expect(getRecordIndexObjectNamePluralFromPathname(pathname)).toBe(expected);
  });
});
