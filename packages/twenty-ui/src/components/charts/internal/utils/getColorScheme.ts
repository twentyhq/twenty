import { type GraphColorRegistry } from '@ui/components/charts/internal/types/GraphColorRegistry';
import { type GraphColorScheme } from '@ui/components/charts/internal/types/GraphColorScheme';
import { generateGroupColor } from '@ui/components/charts/internal/utils/generateGroupColor';
import { getColorSchemeByIndex } from '@ui/components/charts/internal/utils/getColorSchemeByIndex';
import { type ThemeColor } from '@ui/theme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

export const getColorScheme = ({
  registry,
  seriesColor,
  chartColor,
  colorKey,
  alphabeticalRankByKey,
}: {
  registry: GraphColorRegistry;
  seriesColor?: ThemeColor;
  chartColor?: ThemeColor;
  colorKey: string;
  alphabeticalRankByKey: ReadonlyMap<string, number>;
}): GraphColorScheme => {
  const alphabeticalRank = alphabeticalRankByKey.get(colorKey);

  if (!isDefined(alphabeticalRank)) {
    throw new Error(
      doNotTranslate(`Missing alphabetical rank for color key "${colorKey}"`),
    );
  }

  if (isDefined(seriesColor) && isDefined(registry[seriesColor])) {
    return registry[seriesColor];
  }

  if (isDefined(chartColor) && isDefined(registry[chartColor])) {
    return {
      ...registry[chartColor],
      solid: generateGroupColor({
        colorScheme: registry[chartColor],
        groupIndex: alphabeticalRank,
        totalGroups: alphabeticalRankByKey.size,
      }),
    };
  }

  return getColorSchemeByIndex(registry, alphabeticalRank);
};
