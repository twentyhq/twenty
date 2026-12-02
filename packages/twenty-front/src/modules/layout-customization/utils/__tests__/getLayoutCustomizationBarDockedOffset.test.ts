import { getLayoutCustomizationBarDockedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarDockedOffset';

const maxOffset = { x: 600, y: 700 };

describe('getLayoutCustomizationBarDockedOffset', () => {
  it('should pin the bar to the edges it is docked to', () => {
    expect(
      getLayoutCustomizationBarDockedOffset({
        offset: { x: 12, y: -3 },
        maxOffset,
        edges: ['top', 'left'],
      }),
    ).toEqual({ x: 0, y: 0 });
  });

  it('should follow the right edge when the window changes size', () => {
    expect(
      getLayoutCustomizationBarDockedOffset({
        offset: { x: 800, y: 300 },
        maxOffset,
        edges: ['right'],
      }),
    ).toEqual({ x: 600, y: 300 });
  });

  it('should keep the free axis inside the window', () => {
    expect(
      getLayoutCustomizationBarDockedOffset({
        offset: { x: 900, y: 0 },
        maxOffset,
        edges: ['top'],
      }),
    ).toEqual({ x: 600, y: 0 });
  });
});
