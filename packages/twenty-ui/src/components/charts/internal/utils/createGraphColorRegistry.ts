import { GRAPH_PALETTE_COLOR_ORDER } from '@ui/components/charts/internal/constants/GraphPaletteColorOrder';
import { type GraphColorRegistry } from '@ui/components/charts/internal/types/GraphColorRegistry';
import { type GraphColorScheme } from '@ui/components/charts/internal/types/GraphColorScheme';
import { type ThemeType } from '@ui/theme';

const SCALE_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const createGraphColorRegistry = (
  colorSource: ThemeType['color'],
): GraphColorRegistry =>
  Object.fromEntries(
    GRAPH_PALETTE_COLOR_ORDER.map((colorName) => [
      colorName,
      {
        name: colorName,
        solid: colorSource[`${colorName}8`],
        variations: SCALE_STEPS.map(
          (step) => colorSource[`${colorName}${step}`],
        ) as GraphColorScheme['variations'],
      },
    ]),
  );
