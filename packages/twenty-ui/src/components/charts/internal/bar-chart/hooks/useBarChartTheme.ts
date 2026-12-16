import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { parseFontSizeToPx } from '@ui/components/charts/internal/utils/parseFontSizeToPx';
import { useTheme } from '@ui/theme';

export const useBarChartTheme = () => {
  const theme = useTheme();

  const tickFontSize = COMMON_CHART_CONSTANTS.AXIS_FONT_SIZE;
  const legendFontSize = parseFontSizeToPx(theme.font.size.sm, tickFontSize);

  return {
    axis: {
      domain: {
        line: {
          stroke: theme.border.color.light,
          strokeWidth: 1,
        },
      },
      ticks: {
        line: {
          stroke: theme.border.color.light,
          strokeWidth: 1,
        },
        text: {
          fill: theme.font.color.secondary,
          fontSize: tickFontSize,
        },
      },
      legend: {
        text: {
          fill: theme.font.color.primary,
          fontSize: legendFontSize,
          fontWeight: theme.font.weight.medium,
        },
      },
    },
    grid: {
      line: {
        stroke: theme.border.color.light,
        strokeWidth: 1,
      },
    },
    labels: {
      text: {
        fontSize: tickFontSize,
        fontWeight: theme.font.weight.medium,
      },
    },
  };
};
