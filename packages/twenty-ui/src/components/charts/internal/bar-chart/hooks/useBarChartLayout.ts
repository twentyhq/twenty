import { type AxisLayerConfig } from '@ui/components/charts/internal/chart-core/types/AxisLayerConfig';
import { getChartInnerDimensions } from '@ui/components/charts/internal/chart-core/utils/getChartInnerDimensions';
import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { getBarChartInnerPadding } from '@ui/components/charts/internal/bar-chart/utils/getBarChartInnerPadding';
import { getBarChartLayout } from '@ui/components/charts/internal/bar-chart/utils/getBarChartLayout';
import { type ChartAxisTheme } from '@ui/components/charts/internal/types/ChartAxisTheme';
import { resolveAxisFontSizes } from '@ui/components/charts/internal/utils/resolveAxisFontSizes';
import { useMemo } from 'react';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type UseBarChartLayoutParams = {
  axisTheme: ChartAxisTheme;
  axisConfig?: {
    xAxisLabel?: string;
    yAxisLabel?: string;
  };
  chartHeight: number;
  chartWidth: number;
  data: BarChartDatum[];
  effectiveValueRange: { minimum: number; maximum: number };
  hasExplicitRangeBounds: boolean;
  formatValue: (value: number) => string;
  groupMode: 'grouped' | 'stacked';
  indexBy: string;
  keys: string[];
  layout: BarChartLayout;
  rightTickLabels?: string[];
};

type UseBarChartLayoutResult = {
  axisBottomConfiguration: ReturnType<
    typeof getBarChartLayout
  >['axisBottomConfiguration'];
  axisLayerConfig: AxisLayerConfig;
  categoryValues: string[];
  innerHeight: number;
  innerPadding: number;
  innerWidth: number;
  margins: ReturnType<typeof getBarChartLayout>['margins'];
  resolvedCategoryTickValues: (string | number)[];
  formatBottomTick: (value: string | number) => string;
  formatLeftTick: (value: string | number) => string;
  valueDomain: ReturnType<typeof getBarChartLayout>['valueDomain'];
  valueTickValues: ReturnType<typeof getBarChartLayout>['valueTickValues'];
};

export const useBarChartLayout = ({
  axisTheme,
  axisConfig,
  chartHeight,
  chartWidth,
  data,
  effectiveValueRange,
  hasExplicitRangeBounds,
  formatValue,
  groupMode,
  indexBy,
  keys,
  layout,
  rightTickLabels,
}: UseBarChartLayoutParams): UseBarChartLayoutResult => {
  const { tickFontSize, legendFontSize } = resolveAxisFontSizes(axisTheme);

  const {
    margins,
    axisBottomConfiguration,
    axisLeftConfiguration,
    valueTickValues,
    valueDomain,
  } = getBarChartLayout({
    axisTheme,
    chartHeight,
    chartWidth,
    data,
    effectiveMaximumValue: effectiveValueRange.maximum,
    effectiveMinimumValue: effectiveValueRange.minimum,
    hasExplicitRangeBounds,
    formatValue,
    indexBy,
    layout,
    rightTickLabels,
    xAxisLabel: axisConfig?.xAxisLabel,
    yAxisLabel: axisConfig?.yAxisLabel,
  });

  const innerPadding = getBarChartInnerPadding({
    chartHeight,
    chartWidth,
    dataLength: data.length,
    groupMode,
    keysLength: keys.length,
    layout,
    margins,
  });

  const { innerWidth, innerHeight } = getChartInnerDimensions({
    chartWidth,
    chartHeight,
    margins,
  });

  const categoryValues = useMemo(
    () => data.map((item) => String(item[indexBy] ?? '')),
    [data, indexBy],
  );

  const categoryTickValues =
    layout === 'vertical'
      ? axisBottomConfiguration.tickValues
      : axisLeftConfiguration.tickValues;

  const resolvedCategoryTickValues = useMemo(
    () =>
      Array.isArray(categoryTickValues) ? categoryTickValues : categoryValues,
    [categoryTickValues, categoryValues],
  );

  const isVerticalLayout = layout === 'vertical';

  const formatBottomTick = (value: string | number): string => {
    const formattedValue = axisBottomConfiguration.format?.(
      isVerticalLayout ? value : Number(value),
    );
    return String(formattedValue ?? value);
  };

  const formatLeftTick = (value: string | number): string => {
    const formattedValue = axisLeftConfiguration.format?.(
      isVerticalLayout ? Number(value) : value,
    );
    return String(formattedValue ?? value);
  };

  const axisLayerConfig: AxisLayerConfig = {
    tickFontSize,
    legendFontSize,
    tickPadding: BAR_CHART_CONSTANTS.TICK_PADDING,
    rotatedLabelsExtraMargin:
      BAR_CHART_CONSTANTS.ROTATED_LABELS_EXTRA_BOTTOM_MARGIN,
    bottomAxisLegendOffset: BAR_CHART_CONSTANTS.BOTTOM_AXIS_LEGEND_OFFSET,
    leftAxisLegendOffsetPadding:
      BAR_CHART_CONSTANTS.LEFT_AXIS_LEGEND_OFFSET_PADDING,
    legendOffsetMarginBuffer:
      COMMON_CHART_CONSTANTS.LEGEND_OFFSET_MARGIN_BUFFER,
    categoryPadding: BAR_CHART_CONSTANTS.OUTER_PADDING_RATIO,
    categoryOuterPaddingPx: BAR_CHART_CONSTANTS.OUTER_PADDING_PX,
  };

  return {
    axisBottomConfiguration,
    axisLayerConfig,
    categoryValues,
    innerHeight,
    innerPadding,
    innerWidth,
    margins,
    resolvedCategoryTickValues,
    formatBottomTick,
    formatLeftTick,
    valueDomain,
    valueTickValues,
  };
};
