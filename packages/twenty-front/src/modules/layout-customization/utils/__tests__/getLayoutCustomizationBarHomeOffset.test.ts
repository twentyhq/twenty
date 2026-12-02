import { getLayoutCustomizationBarHomeOffset } from '@/layout-customization/utils/getLayoutCustomizationBarHomeOffset';

describe('getLayoutCustomizationBarHomeOffset', () => {
  it('should center the bar along the top edge', () => {
    expect(
      getLayoutCustomizationBarHomeOffset({ maxOffset: { x: 600, y: 700 } }),
    ).toEqual({ x: 300, y: 0 });
  });

  it('should land on a whole pixel', () => {
    expect(
      getLayoutCustomizationBarHomeOffset({ maxOffset: { x: 601, y: 700 } }),
    ).toEqual({ x: 301, y: 0 });
  });
});
