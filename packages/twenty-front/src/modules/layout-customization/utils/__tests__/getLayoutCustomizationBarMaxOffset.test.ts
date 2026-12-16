import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';

describe('getLayoutCustomizationBarMaxOffset', () => {
  it('should leave the gutter on both sides of the bar', () => {
    expect(
      getLayoutCustomizationBarMaxOffset({
        barSize: { width: 400, height: 36 },
        viewportSize: { width: 1000, height: 800 },
        gutter: 4,
      }),
    ).toEqual({ x: 592, y: 756 });
  });

  it('should not go below zero when the bar is wider than the window', () => {
    expect(
      getLayoutCustomizationBarMaxOffset({
        barSize: { width: 1200, height: 36 },
        viewportSize: { width: 1000, height: 30 },
        gutter: 4,
      }),
    ).toEqual({ x: 0, y: 0 });
  });
});
