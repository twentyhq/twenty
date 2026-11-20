import { LINE_CHART_CONSTANTS } from '@ui/components/charts/internal/line-chart/constants/LineChartConstants';
import { type GraphColorScheme } from '@ui/utilities/color/internal/chart-palette/types/GraphColorScheme';

export const createAreaFillDef = (
  colorScheme: GraphColorScheme,
  id: string,
) => {
  return {
    id,
    type: 'linearGradient' as const,
    x1: '0%',
    y1: '0%',
    x2: '0%',
    y2: '100%',
    colors: [
      {
        offset: 0,
        color: colorScheme.solid,
        opacity: LINE_CHART_CONSTANTS.AREA_FILL_START_OPACITY,
      },
      {
        offset: LINE_CHART_CONSTANTS.AREA_FILL_END_OFFSET_PERCENT,
        color: colorScheme.solid,
        opacity: LINE_CHART_CONSTANTS.AREA_FILL_END_OPACITY,
      },
    ],
  };
};
