import { type ChartColor } from '@ui/utilities/color/types/ChartColor';
import { createGraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/utils/createGraphColorRegistry';
import { getColorScheme } from '@ui/utilities/color/internal/chart-palette/utils/getColorScheme';
import { type ThemeColor, useTheme } from '@ui/theme';

// Same assignment the charts make to series without their own color, in the alphabetical order of their keys.
export const useChartColors = ({
  count,
  color,
}: {
  count: number;
  color?: ThemeColor;
}): ChartColor[] => {
  const theme = useTheme();
  const registry = createGraphColorRegistry(theme.color);
  const alphabeticalRankByKey = new Map(
    Array.from({ length: count }, (_, rank) => [String(rank), rank]),
  );

  return [...alphabeticalRankByKey.keys()].map((colorKey) => {
    const colorScheme = getColorScheme({
      registry,
      chartColor: color,
      colorKey,
      alphabeticalRankByKey,
    });

    return { colorName: colorScheme.name, value: colorScheme.solid };
  });
};
