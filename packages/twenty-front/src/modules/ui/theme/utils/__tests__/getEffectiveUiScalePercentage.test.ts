import { type UiScale } from '@/ui/theme/types/UiScale';
import { getEffectiveUiScalePercentage } from '@/ui/theme/utils/getEffectiveUiScalePercentage';

describe('getEffectiveUiScalePercentage', () => {
  it.each<[UiScale, string | undefined, number]>([
    ['Default', '107', 107],
    ['Default', 'Large', 110],
    ['103', '110', 103],
    ['100', '110', 100],
    ['Smaller', 'Larger', 90],
  ])(
    'resolves member scale %s over workspace scale %s to %i',
    (memberUiScale, workspaceUiScale, expectedPercentage) => {
      expect(
        getEffectiveUiScalePercentage({ memberUiScale, workspaceUiScale }),
      ).toBe(expectedPercentage);
    },
  );

  it.each([undefined, 'Huge', '300'])(
    'renders at 100 when the workspace scale is %s',
    (workspaceUiScale) => {
      expect(
        getEffectiveUiScalePercentage({
          memberUiScale: 'Default',
          workspaceUiScale,
        }),
      ).toBe(100);
    },
  );
});
