import { getLayoutCustomizationBarFillets } from '@/layout-customization/utils/getLayoutCustomizationBarFillets';

const OUTSIDE = 'calc(-1 * var(--layout-customization-fillet))';

describe('getLayoutCustomizationBarFillets', () => {
  it('should place an inside corner on both sides of a single docked edge', () => {
    expect(getLayoutCustomizationBarFillets(['top'])).toEqual([
      {
        key: 'top-start',
        style: {
          top: '0',
          left: OUTSIDE,
          '--layout-customization-fillet-center': '0 100%',
        },
      },
      {
        key: 'top-end',
        style: {
          top: '0',
          right: OUTSIDE,
          '--layout-customization-fillet-center': '100% 100%',
        },
      },
    ]);
  });

  it('should place side dock corners above and below the bar', () => {
    expect(getLayoutCustomizationBarFillets(['right'])).toEqual([
      {
        key: 'right-start',
        style: {
          right: '0',
          top: OUTSIDE,
          '--layout-customization-fillet-center': '0 0',
        },
      },
      {
        key: 'right-end',
        style: {
          right: '0',
          bottom: OUTSIDE,
          '--layout-customization-fillet-center': '0 100%',
        },
      },
    ]);
  });

  it('should skip the inside corners that fall into the window corner', () => {
    expect(
      getLayoutCustomizationBarFillets(['top', 'left']).map(({ key }) => key),
    ).toEqual(['top-end', 'left-end']);
  });

  it('should add no inside corner when floating', () => {
    expect(getLayoutCustomizationBarFillets([])).toEqual([]);
  });
});
