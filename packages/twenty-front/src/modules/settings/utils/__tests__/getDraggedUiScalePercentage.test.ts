import { getDraggedUiScalePercentage } from '@/settings/utils/getDraggedUiScalePercentage';

const LEFT_TO_RIGHT_TRACK = { minX: 100, maxX: 450, grabOffsetX: 0 };
const RIGHT_TO_LEFT_TRACK = { minX: 450, maxX: 100, grabOffsetX: 0 };

describe('getDraggedUiScalePercentage', () => {
  it.each([
    { pointerX: 100, percentage: 90 },
    { pointerX: 204, percentage: 100 },
    { pointerX: 450, percentage: 125 },
    { pointerX: 20, percentage: 90 },
    { pointerX: 900, percentage: 125 },
  ])('should read $percentage% at $pointerX', ({ pointerX, percentage }) => {
    expect(getDraggedUiScalePercentage(LEFT_TO_RIGHT_TRACK, pointerX)).toBe(
      percentage,
    );
  });

  it('should keep the percentage of a thumb grabbed off its center', () => {
    expect(
      getDraggedUiScalePercentage(
        { ...LEFT_TO_RIGHT_TRACK, grabOffsetX: 7 },
        207,
      ),
    ).toBe(100);
  });

  it('should grow towards the left in right-to-left layouts', () => {
    expect(getDraggedUiScalePercentage(RIGHT_TO_LEFT_TRACK, 100)).toBe(125);
    expect(getDraggedUiScalePercentage(RIGHT_TO_LEFT_TRACK, 450)).toBe(90);
  });
});
