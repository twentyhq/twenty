import { getCategoryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCategoryFilterDisplayValue';

const categories = ['Mobile', 'Work', 'Home', 'Fax'].map((label, position) => ({
  id: label,
  label,
  value: label.toUpperCase(),
  icon: 'IconTag',
  position,
}));

describe('getCategoryFilterDisplayValue', () => {
  it('should list the labels of the selected categories', () => {
    expect(
      getCategoryFilterDisplayValue({
        categories,
        selectedCategoryValues: ['WORK', 'MOBILE'],
      }),
    ).toBe('Work, Mobile');
  });

  it('should show a removed category by its stored value', () => {
    expect(
      getCategoryFilterDisplayValue({
        categories,
        selectedCategoryValues: ['PAGER'],
      }),
    ).toBe('PAGER');
  });

  it('should count categories past three', () => {
    expect(
      getCategoryFilterDisplayValue({
        categories,
        selectedCategoryValues: ['MOBILE', 'WORK', 'HOME', 'FAX'],
      }),
    ).toBe('4 categories');
  });
});
