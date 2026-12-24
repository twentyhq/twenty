import { DATE_PICKER_DROPDOWN_CONTENT_WIDTH } from '@/object-record/object-filter-dropdown/constants/DatePickerDropdownContentWidth';
import { getFilterValueDropdownContentWidth } from '@/object-record/object-filter-dropdown/utils/getFilterValueDropdownContentWidth';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

describe('getFilterValueDropdownContentWidth', () => {
  it.each(['DATE', 'DATE_TIME'] as const)(
    'should fit the date picker for %s filters',
    (filterType) => {
      expect(getFilterValueDropdownContentWidth(filterType)).toBe(
        DATE_PICKER_DROPDOWN_CONTENT_WIDTH,
      );
    },
  );

  it.each(['SELECT', 'RELATION', 'ADDRESS', 'BOOLEAN'] as const)(
    'should use the extra large width for %s filters',
    (filterType) => {
      expect(getFilterValueDropdownContentWidth(filterType)).toBe(
        GenericDropdownContentWidth.ExtraLarge,
      );
    },
  );
});
