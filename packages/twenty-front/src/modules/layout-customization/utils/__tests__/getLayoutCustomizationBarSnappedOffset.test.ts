import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';

const baseArgs = {
  barSize: { width: 300, height: 36 },
  viewportSize: { width: 1000, height: 800 },
  gutter: 4,
  snapDistance: 40,
};

describe('getLayoutCustomizationBarSnappedOffset', () => {
  it('should dock onto the top gutter when dropped close to it', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: 120, y: 25 },
      }),
    ).toEqual({ x: 120, y: 0, edge: 'top' });
  });

  it('should dock onto the bottom gutter when dropped close to it', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: 0, y: 730 },
      }),
    ).toEqual({ x: 0, y: 800 - 4 * 2 - 36, edge: 'bottom' });
  });

  it('should dock onto a side gutter when dropped close to it', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: -340, y: 300 },
      }),
    ).toEqual({ x: 4 - 350, y: 300, edge: 'left' });
  });

  it('should leave the bar floating when dropped away from every edge', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: -100, y: 300 },
      }),
    ).toEqual({ x: -100, y: 300, edge: null });
  });
});
