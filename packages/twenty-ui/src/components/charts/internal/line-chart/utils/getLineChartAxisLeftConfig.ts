import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';

type LineChartAxisLeftConfigParams = {
  yAxisLabel?: string;
  formatValue: (value: number) => string;
  tickValues?: number[];
  marginLeft: number;
};

export const getLineChartAxisLeftConfig = ({
  yAxisLabel,
  formatValue,
  tickValues,
  marginLeft,
}: LineChartAxisLeftConfigParams) => {
  return {
    tickSize: COMMON_CHART_CONSTANTS.TICK_SIZE,
    tickPadding: COMMON_CHART_CONSTANTS.TICK_PADDING,
    tickRotation: COMMON_CHART_CONSTANTS.NO_ROTATION_ANGLE,
    tickValues,
    legend: yAxisLabel,
    legendPosition: 'middle' as const,
    legendOffset:
      -marginLeft + COMMON_CHART_CONSTANTS.LEFT_AXIS_LEGEND_OFFSET_PADDING,
    format: (value: number) => formatValue(value),
  };
};
