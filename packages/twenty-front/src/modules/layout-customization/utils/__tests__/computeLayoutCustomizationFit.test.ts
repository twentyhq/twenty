import { computeLayoutCustomizationFit } from '@/layout-customization/utils/computeLayoutCustomizationFit';

describe('computeLayoutCustomizationFit', () => {
  it('should leave the same padding on every side once scaled', () => {
    const viewportWidth = 1440;
    const viewportHeight = 900;
    const padding = 4;

    const { scaleX, scaleY } = computeLayoutCustomizationFit({
      viewportWidth,
      viewportHeight,
      padding,
    });

    expect(viewportWidth * scaleX).toBeCloseTo(viewportWidth - padding * 2);
    expect(viewportHeight * scaleY).toBeCloseTo(viewportHeight - padding * 2);
  });
});
