import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { getBarChartAxisConfigs } from '@ui/components/charts/internal/bar-chart/utils/getBarChartAxisConfigs';
import {
  getBarChartTickConfig,
  type BarChartTickConfig,
} from '@ui/components/charts/internal/bar-chart/utils/getBarChartTickConfig';
import { truncateTickLabel } from '@ui/components/charts/internal/bar-chart/utils/truncateTickLabel';
import { type ChartAxisTheme } from '@ui/components/charts/internal/types/ChartAxisTheme';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { computeLeftAxisTitleWidth } from '@ui/components/charts/internal/utils/computeLeftAxisTitleWidth';
import { computeBottomLegendOffsetFromText } from '@ui/components/charts/internal/utils/computeBottomLegendOffsetFromText';
import { computeChartMargins } from '@ui/components/charts/internal/utils/computeChartMargins';
import { computeValueTickValues } from '@ui/components/charts/internal/utils/computeValueTickValues';
import { resolveAxisFontSizes } from '@ui/components/charts/internal/utils/resolveAxisFontSizes';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type GetBarChartLayoutParams = {
  axisTheme: ChartAxisTheme;
  chartWidth: number;
  chartHeight: number;
  data: BarChartDatum[];
  indexBy: string;
  layout: BarChartLayout;
  xAxisLabel?: string;
  yAxisLabel?: string;
  formatValue: (value: number) => string;
  effectiveMinimumValue: number;
  effectiveMaximumValue: number;
  hasExplicitRangeBounds?: boolean;
  rightTickLabels?: string[];
};

type BarChartLayoutResult = {
  margins: ChartMargins;
  axisBottomConfiguration: ReturnType<
    typeof getBarChartAxisConfigs
  >['axisBottom'];
  axisLeftConfiguration: ReturnType<typeof getBarChartAxisConfigs>['axisLeft'];
  valueTickValues: number[];
  valueDomain: { min: number; max: number };
};

const resolveMarginInputs = ({
  tickConfiguration,
  tickResult,
  layout,
  formatValue,
}: {
  tickConfiguration: BarChartTickConfig;
  tickResult: ReturnType<typeof computeValueTickValues>;
  layout: BarChartLayout;
  formatValue: (value: number) => string;
}) => {
  const formatCategoryTick = (value: string | number, maxLength: number) =>
    truncateTickLabel(String(value), maxLength);
  const formatValueTick = (value: number, maxLength: number) =>
    truncateTickLabel(formatValue(value), maxLength);

  const bottomTickLabels =
    layout === 'vertical'
      ? tickConfiguration.categoryTickValues.map((value) =>
          formatCategoryTick(
            value,
            tickConfiguration.maxBottomAxisTickLabelLength,
          ),
        )
      : tickResult.tickValues.map((value) =>
          formatValueTick(
            value,
            tickConfiguration.maxBottomAxisTickLabelLength,
          ),
        );

  const leftTickLabels =
    layout === 'vertical'
      ? tickResult.tickValues.map((value) => formatValue(value))
      : tickConfiguration.categoryTickValues.map((value) => String(value));

  return { bottomTickLabels, leftTickLabels };
};

const resolveAxisBottomConfiguration = ({
  axisBottomConfigurationBase,
  margins,
  bottomLegendOffset,
}: {
  axisBottomConfigurationBase: ReturnType<
    typeof getBarChartAxisConfigs
  >['axisBottom'];
  margins: ChartMargins;
  bottomLegendOffset?: number;
}) => {
  const resolvedLegendOffset =
    bottomLegendOffset ?? axisBottomConfigurationBase.legendOffset;

  return {
    ...axisBottomConfigurationBase,
    legendOffset: Math.min(
      resolvedLegendOffset,
      Math.max(
        margins.bottom - COMMON_CHART_CONSTANTS.LEGEND_OFFSET_MARGIN_BUFFER,
        0,
      ),
    ),
  };
};

export const getBarChartLayout = ({
  axisTheme,
  chartWidth,
  chartHeight,
  data,
  indexBy,
  layout,
  xAxisLabel,
  yAxisLabel,
  formatValue,
  effectiveMinimumValue,
  effectiveMaximumValue,
  hasExplicitRangeBounds = false,
  rightTickLabels = [],
}: GetBarChartLayoutParams): BarChartLayoutResult => {
  const { tickFontSize, legendFontSize } = resolveAxisFontSizes(axisTheme);
  const leftAxisTitleWidth = computeLeftAxisTitleWidth({
    yAxisLabel,
    legendFontSize,
  });

  const { margins, tickConfiguration, valueTickResult, bottomLegendOffset } =
    computeChartMargins({
      tickFontSize,
      legendFontSize,
      xAxisLabel,
      yAxisLabel,
      initialTickRotation: BAR_CHART_CONSTANTS.NO_ROTATION_ANGLE,
      computeTickConfig: (currentMargins) =>
        getBarChartTickConfig({
          width: chartWidth,
          height: chartHeight,
          data,
          indexBy,
          axisFontSize: tickFontSize,
          layout,
          margins: currentMargins,
          leftAxisTitleWidth,
        }),
      computeValueTickValues: (currentTickConfiguration) =>
        computeValueTickValues({
          minimum: effectiveMinimumValue,
          maximum: effectiveMaximumValue,
          tickCount: currentTickConfiguration.numberOfValueTicks,
          preserveDomainBounds: hasExplicitRangeBounds,
        }),
      getTickRotation: (currentTickConfiguration) =>
        currentTickConfiguration.bottomAxisTickRotation,
      getBottomLegendOffset: (parameters) =>
        computeBottomLegendOffsetFromText({
          tickLabels: parameters.marginInputs.bottomTickLabels,
          tickFontSize,
          tickRotation: parameters.tickConfiguration.bottomAxisTickRotation,
        }),
      resolveMarginInputs: (currentTickConfiguration, tickResult) => {
        const marginInputs = resolveMarginInputs({
          tickConfiguration: currentTickConfiguration,
          tickResult,
          layout,
          formatValue,
        });

        return {
          ...marginInputs,
          rightTickLabels,
        };
      },
    });

  const { tickValues: valueTickValues, domain: valueDomain } = valueTickResult;

  const {
    axisBottom: axisBottomConfigurationBase,
    axisLeft: axisLeftConfiguration,
  } = getBarChartAxisConfigs({
    layout,
    xAxisLabel,
    yAxisLabel,
    formatValue,
    valueTickValues,
    tickConfiguration,
    margins,
  });

  const axisBottomConfiguration = resolveAxisBottomConfiguration({
    axisBottomConfigurationBase,
    margins,
    bottomLegendOffset,
  });

  return {
    margins,
    axisBottomConfiguration,
    axisLeftConfiguration,
    valueTickValues,
    valueDomain,
  };
};
