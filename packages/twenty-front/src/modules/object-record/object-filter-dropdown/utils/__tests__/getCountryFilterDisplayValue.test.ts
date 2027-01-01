import { getCountryFilterDisplayValue } from '@/object-record/object-filter-dropdown/utils/getCountryFilterDisplayValue';

const COUNTRY_NAMES = ['France', 'Spain', 'Italy', 'Peru', 'Chile', 'Japan'];

describe('getCountryFilterDisplayValue', () => {
  it('should list up to five countries', () => {
    expect(getCountryFilterDisplayValue(COUNTRY_NAMES.slice(0, 5))).toBe(
      'France, Spain, Italy, Peru, Chile',
    );
  });

  it('should count more than five countries', () => {
    expect(getCountryFilterDisplayValue(COUNTRY_NAMES)).toBe('6 countries');
  });
});
