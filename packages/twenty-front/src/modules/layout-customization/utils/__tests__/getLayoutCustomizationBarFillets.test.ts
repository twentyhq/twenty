import { getLayoutCustomizationBarFillets } from '@/layout-customization/utils/getLayoutCustomizationBarFillets';

describe('getLayoutCustomizationBarFillets', () => {
  it('should add an inside corner on both sides of a single docked edge', () => {
    expect(getLayoutCustomizationBarFillets(['top'])).toEqual([
      { edge: 'top', side: 'start' },
      { edge: 'top', side: 'end' },
    ]);
  });

  it('should skip the inside corners that fall into the window corner', () => {
    expect(getLayoutCustomizationBarFillets(['top', 'left'])).toEqual([
      { edge: 'top', side: 'end' },
      { edge: 'left', side: 'end' },
    ]);
  });

  it('should add no inside corner when floating', () => {
    expect(getLayoutCustomizationBarFillets([])).toEqual([]);
  });
});
