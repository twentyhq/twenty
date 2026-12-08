import { BarChartLayers } from '@ui/components/charts/internal/bar-chart/components/BarChartLayers';
import { useBarChartLayout } from '@ui/components/charts/internal/bar-chart/hooks/useBarChartLayout';
import { useBarChartTheme } from '@ui/components/charts/internal/bar-chart/hooks/useBarChartTheme';
import { useMemoizedBarPositions } from '@ui/components/charts/internal/bar-chart/hooks/useMemoizedBarPositions';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarChartSliceHoverData } from '@ui/components/charts/internal/bar-chart/types/BarChartSliceHoverData';
import { computeAllCategorySlices } from '@ui/components/charts/internal/bar-chart/utils/computeAllCategorySlices';
import { getSliceHoverDataFromMouseEvent } from '@ui/components/charts/internal/bar-chart/utils/getSliceHoverDataFromMouseEvent';
import { hasNegativeValuesInData } from '@ui/components/charts/internal/bar-chart/utils/hasNegativeValuesInData';
import styles from '@ui/components/charts/internal/chart-core/layers/ChartLayers.module.scss';
import { type MouseEvent } from 'react';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { useTheme } from '@ui/theme';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type BarChartPlotProps = {
  data: BarChartDatum[];
  indexBy: string;
  keys: string[];
  enrichedKeysMap: Map<string, BarChartEnrichedKey>;
  chartWidth: number;
  chartHeight: number;
  layout: BarChartLayout;
  groupMode: 'grouped' | 'stacked';
  effectiveValueRange: { minimum: number; maximum: number };
  hasExplicitRangeBounds: boolean;
  formatAxisValue: (value: number) => string;
  formatLabelValue: (value: number) => string;
  highlightedLegendId: string | null;
  axisConfig?: {
    xAxisLabel?: string;
    yAxisLabel?: string;
    showGrid?: boolean;
  };
  rightTickLabels?: string[];
  dataLabelsConfig?: {
    show: boolean;
    omitNullValues: boolean;
  };
  hoveredSliceIndexValue: string | null;
  onSliceHover: (data: BarChartSliceHoverData | null) => void;
  onSliceClick?: (slice: BarChartSlice) => void;
  onSliceLeave: () => void;
  allowDataTransitions: boolean;
  hasNoData?: boolean;
};

export const BarChartPlot = ({
  data,
  indexBy,
  keys,
  enrichedKeysMap,
  chartWidth,
  chartHeight,
  layout,
  groupMode,
  effectiveValueRange,
  hasExplicitRangeBounds,
  formatAxisValue,
  formatLabelValue,
  highlightedLegendId,
  axisConfig,
  rightTickLabels,
  dataLabelsConfig,
  hoveredSliceIndexValue,
  onSliceHover,
  onSliceClick,
  onSliceLeave,
  allowDataTransitions,
  hasNoData = false,
}: BarChartPlotProps) => {
  const theme = useTheme();

  const chartTheme = useBarChartTheme();
  const {
    axisBottomConfiguration,
    axisLayerConfig,
    categoryValues,
    formatBottomTick,
    formatLeftTick,
    innerHeight,
    innerPadding,
    innerWidth,
    margins,
    resolvedCategoryTickValues,
    valueDomain,
    valueTickValues,
  } = useBarChartLayout({
    axisTheme: chartTheme.axis,
    axisConfig,
    chartHeight,
    chartWidth,
    data,
    effectiveValueRange,
    hasExplicitRangeBounds,
    formatValue: formatAxisValue,
    groupMode,
    indexBy,
    keys,
    layout,
    rightTickLabels,
  });

  const isVerticalLayout = layout === 'vertical';

  const hasNegativeValues = hasNegativeValuesInData(data, keys);

  const showGrid = axisConfig?.showGrid ?? true;
  const showValues = dataLabelsConfig?.show ?? false;
  const omitNullValues = dataLabelsConfig?.omitNullValues ?? false;
  const showTotalsValues = showValues && !hasNoData;

  const shouldIncludeZeroValuesForLabels =
    showValues && !hasNoData && !omitNullValues;

  const barsWithOptionalZeroValues = useMemoizedBarPositions({
    data,
    indexBy,
    keys,
    enrichedKeysMap,
    chartWidth,
    chartHeight,
    margins,
    layout,
    groupMode,
    valueDomain,
    innerPadding,
    includeZeroValues: shouldIncludeZeroValuesForLabels,
  });

  const bars = shouldIncludeZeroValuesForLabels
    ? barsWithOptionalZeroValues.filter((bar) => bar.value !== 0)
    : barsWithOptionalZeroValues;

  const labelBars = shouldIncludeZeroValuesForLabels
    ? barsWithOptionalZeroValues
    : bars;

  const slices = computeAllCategorySlices({
    data,
    indexBy,
    bars,
    isVerticalLayout: isVerticalLayout,
    chartWidth,
    chartHeight,
    margins,
  });

  const hoveredSlice = isDefined(hoveredSliceIndexValue)
    ? (slices.find((slice) => slice.indexValue === hoveredSliceIndexValue) ??
      null)
    : null;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const sliceHoverData = getSliceHoverDataFromMouseEvent({
      event,
      margins,
      innerWidth,
      innerHeight,
      slices,
      isVerticalLayout,
    });

    if (!isDefined(sliceHoverData)) {
      if (isDefined(hoveredSliceIndexValue)) {
        onSliceHover(null);
      }
      return;
    }

    if (sliceHoverData.slice.indexValue === hoveredSliceIndexValue) {
      return;
    }

    onSliceHover(sliceHoverData);
  };

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!isDefined(onSliceClick)) {
      return;
    }

    const sliceHoverData = getSliceHoverDataFromMouseEvent({
      event,
      margins,
      innerWidth,
      innerHeight,
      slices,
      isVerticalLayout,
    });

    if (isDefined(sliceHoverData)) {
      onSliceClick(sliceHoverData.slice);
    }
  };

  return (
    <div
      role="presentation"
      className={styles.plot}
      data-clickable={isDefined(onSliceClick) ? '' : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={onSliceLeave}
      onClick={handleClick}
    >
      <BarChartLayers
        allowDataTransitions={allowDataTransitions}
        axisBottomTickRotation={axisBottomConfiguration.tickRotation}
        axisConfig={axisLayerConfig}
        bars={bars}
        categoryValues={categoryValues}
        categoryTickValues={resolvedCategoryTickValues}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        formatBottomTick={formatBottomTick}
        formatLeftTick={formatLeftTick}
        formatValue={formatLabelValue}
        groupMode={groupMode}
        hasNegativeValues={hasNegativeValues}
        hasNoData={hasNoData}
        highlightedLegendId={highlightedLegendId}
        hoveredSlice={hoveredSlice}
        innerHeight={innerHeight}
        innerWidth={innerWidth}
        labelBars={labelBars}
        layout={layout}
        margins={margins}
        omitNullValues={omitNullValues}
        offset={theme.spacingMultiplicator * 2}
        showGrid={showGrid}
        showValues={showTotalsValues}
        valueDomain={valueDomain}
        valueTickValues={valueTickValues}
        xAxisLabel={axisConfig?.xAxisLabel}
        yAxisLabel={axisConfig?.yAxisLabel}
      />
    </div>
  );
};
