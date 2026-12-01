import { computeLayoutCustomizationFit } from '@/layout-customization/utils/computeLayoutCustomizationFit';

describe('computeLayoutCustomizationFit', () => {
  it('should leave the same padding on every side once scaled', () => {
    const viewportWidth = 1440;
    const viewportHeight = 900;
    const padding = 12;

    const { scale, width, height } = computeLayoutCustomizationFit({
      viewportWidth,
      viewportHeight,
      padding,
    });

    expect(width * scale).toBeCloseTo(viewportWidth - padding * 2);
    expect(height * scale).toBeCloseTo(viewportHeight - padding * 2);
  });

  it('should scale by the tighter axis', () => {
    const { scale } = computeLayoutCustomizationFit({
      viewportWidth: 400,
      viewportHeight: 1000,
      padding: 20,
    });

    expect(scale).toBeCloseTo(0.9);
  });
});
