import { getLayoutCustomizationBarCornerRoundness } from '@/layout-customization/utils/getLayoutCustomizationBarCornerRoundness';

const maxOffset = { x: 600, y: 700 };
const ramp = 12;

describe('getLayoutCustomizationBarCornerRoundness', () => {
  it('should square the corners touching the gutters when docked in a corner', () => {
    expect(
      getLayoutCustomizationBarCornerRoundness({
        offset: { x: 0, y: 0 },
        maxOffset,
        ramp,
      }),
    ).toEqual({ topLeft: 0, topRight: 0, bottomRight: 1, bottomLeft: 0 });
  });

  it('should round every corner once away from all edges', () => {
    expect(
      getLayoutCustomizationBarCornerRoundness({
        offset: { x: 300, y: 300 },
        maxOffset,
        ramp,
      }),
    ).toEqual({ topLeft: 1, topRight: 1, bottomRight: 1, bottomLeft: 1 });
  });

  it('should round the corners progressively while leaving an edge', () => {
    expect(
      getLayoutCustomizationBarCornerRoundness({
        offset: { x: 300, y: 6 },
        maxOffset,
        ramp,
      }),
    ).toEqual({ topLeft: 0.5, topRight: 0.5, bottomRight: 1, bottomLeft: 1 });
  });

  it('should keep corners square when the spring overshoots past an edge', () => {
    expect(
      getLayoutCustomizationBarCornerRoundness({
        offset: { x: 300, y: -5 },
        maxOffset,
        ramp,
      }),
    ).toEqual({ topLeft: 0, topRight: 0, bottomRight: 1, bottomLeft: 1 });
  });

  it('should keep corners square when the spring overshoots past the far corner', () => {
    expect(
      getLayoutCustomizationBarCornerRoundness({
        offset: { x: 605, y: 705 },
        maxOffset,
        ramp,
      }),
    ).toEqual({ topLeft: 1, topRight: 0, bottomRight: 0, bottomLeft: 0 });
  });
});
