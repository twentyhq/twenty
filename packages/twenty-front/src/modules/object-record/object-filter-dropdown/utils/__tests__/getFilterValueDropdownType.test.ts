import { getFilterValueDropdownType } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownType';

describe('getFilterValueDropdownType', () => {
  it.each(['DATE', 'DATE_TIME', 'RATING'] as const)(
    'should open %s filters as a panel',
    (filterType) => {
      expect(getFilterValueDropdownType(filterType)).toBe('panel');
    },
  );

  it.each(['SELECT', 'RELATION', 'ADDRESS', 'BOOLEAN', 'ACTOR'] as const)(
    'should open %s filters as a picker',
    (filterType) => {
      expect(getFilterValueDropdownType(filterType)).toBe('picker');
    },
  );
});
