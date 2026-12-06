import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { LINE_CHART_CONSTANTS } from '@ui/components/charts/internal/line-chart/constants/LineChartConstants';
import { type LineChartSeriesWithColor } from '@ui/components/charts/internal/line-chart/types/LineChartSeriesWithColor';
import { getLineChartAxisBottomConfig } from '@ui/components/charts/internal/line-chart/utils/getLineChartAxisBottomConfig';
import { getLineChartAxisLeftConfig } from '@ui/components/charts/internal/line-chart/utils/getLineChartAxisLeftConfig';
import { type ChartAxisTheme } from '@ui/components/charts/internal/types/ChartAxisTheme';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { computeBottomLegendOffsetFromText } from '@ui/components/charts/internal/utils/computeBottomLegendOffsetFromText';
import { computeChartMargins } from '@ui/components/charts/internal/utils/computeChartMargins';
import { computeValueTickValues } from '@ui/components/charts/internal/utils/computeValueTickValues';
import { resolveAxisFontSizes } from '@ui/components/charts/internal/utils/resolveAxisFontSizes';

type GetLineChartLayoutParams = {
  axisTheme: ChartAxisTheme;
  chartWidth: number;
  data: LineChartSeriesWithColor[];
  xAxisLabel?: string;
  yAxisLabel?: string;
  formatValue: (value: number) => string;
  effectiveMinimumValue: number;
  effectiveMaximumValue: number;
};

type LineChartLayout = {
  margins: ChartMargins;
  axisBottomConfiguration: ReturnType<
    typeof getLineChartAxisBottomConfig
  >['config'];
  axisLeftConfiguration: ReturnType<typeof getLineChartAxisLeftConfig>;
  valueTickValues: number[];
  valueDomain: { min: number; max: number };
};

const resolveAxisBottomConfiguration = ({
  axisBottomConfigurationResult,
  margins,
  bottomLegendOffset,
}: {
  axisBottomConfigurationResult: ReturnType<
    typeof getLineChartAxisBottomConfig
  >;
  margins: ChartMargins;
  bottomLegendOffset?: number;
}) => {
  const resolvedLegendOffset =
    bottomLegendOffset ?? axisBottomConfigurationResult.config.legendOffset;

  return {
    ...axisBottomConfigurationResult.config,
    legendOffset: Math.min(
      resolvedLegendOffset,
      Math.max(
        margins.bottom - COMMON_CHART_CONSTANTS.LEGEND_OFFSET_MARGIN_BUFFER,
        0,
      ),
    ),
  };
};

export const getLineChartLayout = ({
  axisTheme,
  chartWidth,
  data,
  xAxisLabel,
  yAxisLabel,
  formatValue,
  effectiveMinimumValue,
  effectiveMaximumValue,
}: GetLineChartLayoutParams): LineChartLayout => {
  const { tickFontSize, legendFontSize } = resolveAxisFontSizes(axisTheme);

  const {
    margins,
    tickConfiguration: axisBottomConfigurationResult,
    valueTickResult,
    bottomLegendOffset,
  } = computeChartMargins({
    tickFontSize,
    legendFontSize,
    xAxisLabel,
    yAxisLabel,
    initialTickRotation: LINE_CHART_CONSTANTS.NO_ROTATION_ANGLE,
    computeTickConfig: (currentMargins) =>
      getLineChartAxisBottomConfig({
        xAxisLabel,
        width: chartWidth,
        data,
        marginLeft: currentMargins.left,
        marginRight: currentMargins.right,
        axisFontSize: tickFontSize,
      }),
    computeValueTickValues: () =>
      computeValueTickValues({
        minimum: effectiveMinimumValue,
        maximum: effectiveMaximumValue,
        tickCount: LINE_CHART_CONSTANTS.DEFAULT_TICK_COUNT,
      }),
    getTickRotation: (tickConfiguration) =>
      tickConfiguration.config.tickRotation,
    getBottomLegendOffset: (parameters) =>
      computeBottomLegendOffsetFromText({
        tickLabels: parameters.marginInputs.bottomTickLabels,
        tickFontSize,
        tickRotation: parameters.tickConfiguration.config.tickRotation,
      }),
    resolveMarginInputs: (tickConfiguration, tickResult) => ({
      bottomTickLabels: (tickConfiguration.config.tickValues ?? []).map(
        (value) => tickConfiguration.config.format(value),
      ),
      leftTickLabels: tickResult.tickValues.map((value) => formatValue(value)),
    }),
  });

  const axisBottomConfiguration = resolveAxisBottomConfiguration({
    axisBottomConfigurationResult,
    margins,
    bottomLegendOffset,
  });

  const { tickValues: valueTickValues, domain: valueDomain } = valueTickResult;

  const axisLeftConfiguration = getLineChartAxisLeftConfig({
    yAxisLabel,
    formatValue,
    tickValues: valueTickValues,
    marginLeft: margins.left,
  });

  return {
    margins,
    axisBottomConfiguration,
    axisLeftConfiguration,
    valueTickValues,
    valueDomain,
  };
};
