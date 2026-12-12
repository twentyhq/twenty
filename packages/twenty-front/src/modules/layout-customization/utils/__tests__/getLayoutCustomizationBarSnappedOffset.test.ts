import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';

const baseArgs = {
  barSize: { width: 300, height: 36 },
  viewportSize: { width: 1000, height: 800 },
  gutter: 4,
  cornerSnapDistance: 40,
};

const maxX = 1000 - 4 * 2 - 300;
const maxY = 800 - 4 * 2 - 36;

describe('getLayoutCustomizationBarSnappedOffset', () => {
  it('should dock onto the closest edge when dropped in the middle', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: 300, y: 200 },
      }),
    ).toEqual({ x: 300, y: 0, edges: ['top'] });
  });

  it('should dock onto a side when it is the closest edge', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: maxX - 50, y: 400 },
      }),
    ).toEqual({ x: maxX, y: 400, edges: ['right'] });
  });

  it('should dock onto the bottom edge when dropped close to it', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: 200, y: maxY - 10 },
      }),
    ).toEqual({ x: 200, y: maxY, edges: ['bottom'] });
  });

  it('should dock into a corner when dropped close to two edges', () => {
    expect(
      getLayoutCustomizationBarSnappedOffset({
        ...baseArgs,
        offset: { x: 20, y: 10 },
      }),
    ).toEqual({ x: 0, y: 0, edges: ['top', 'left'] });
  });
});
