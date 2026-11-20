import { useRender } from '@base-ui/react/use-render';
import {
  Line,
  type LineCustomSvgLayerProps,
  type LineSeries,
  type Point,
  type SliceTooltipProps,
} from '@nivo/line';
import { clsx } from 'clsx';
import { useId, useMemo, useState } from 'react';

import { type LineChartProps } from '@ui/components/charts/LineChart/types/LineChartProps';
import { ChartLegend } from '@ui/components/charts/internal/components/ChartLegend';
import styles from '@ui/components/charts/internal/components/ChartRoot.module.scss';
import { NoDataLayer } from '@ui/components/charts/internal/components/NoDataLayer';
import { CHART_MOTION_CONFIG } from '@ui/components/charts/internal/constants/ChartMotionConfig';
import { ChartHighlightedLegendIdContext } from '@ui/components/charts/internal/contexts/ChartHighlightedLegendIdContext';
import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useChartLegendState } from '@ui/components/charts/internal/hooks/useChartLegendState';
import { useDelayedCallback } from '@ui/components/charts/internal/hooks/useDelayedCallback';
import { useElementSize } from '@ui/components/charts/internal/hooks/useElementSize';
import {
  CustomCrosshairLayer,
  type SliceHoverData,
} from '@ui/components/charts/internal/line-chart/components/CustomCrosshairLayer';
import { CustomLinesLayer } from '@ui/components/charts/internal/line-chart/components/CustomLinesLayer';
import { CustomPointLabelsLayer } from '@ui/components/charts/internal/line-chart/components/CustomPointLabelsLayer';
import { CustomStackedAreasLayer } from '@ui/components/charts/internal/line-chart/components/CustomStackedAreasLayer';
import { LineChartTooltip } from '@ui/components/charts/internal/line-chart/components/LineChartTooltip';
import { useLineChartData } from '@ui/components/charts/internal/line-chart/hooks/useLineChartData';
import { useLineChartTheme } from '@ui/components/charts/internal/line-chart/hooks/useLineChartTheme';
import { type LineChartDataPoint } from '@ui/components/charts/internal/line-chart/types/LineChartDataPoint';
import { type LineChartTooltipState } from '@ui/components/charts/internal/line-chart/types/LineChartTooltipState';
import { calculateValueRangeFromLineChartSeries } from '@ui/components/charts/internal/line-chart/utils/calculateValueRangeFromLineChartSeries';
import { convertRowsToLineSeries } from '@ui/components/charts/internal/line-chart/utils/convertRowsToLineSeries';
import { getLineChartLayout } from '@ui/components/charts/internal/line-chart/utils/getLineChartLayout';
import { computeEffectiveValueRange } from '@ui/components/charts/internal/utils/computeEffectiveValueRange';
import { createGraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/utils/createGraphColorRegistry';
import { getChartValueFormatters } from '@ui/components/charts/internal/utils/getChartValueFormatters';
import { useTheme } from '@ui/theme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

type LineLayerProps = LineCustomSvgLayerProps<LineSeries>;

const TOOLTIP_HIDE_DELAY_MS = 300;

export const LineChart = ({
  data: rows,
  categoryKey,
  series,
  stacked = false,
  showArea = true,
  color,
  valueAxisMin,
  valueAxisMax,
  categoryAxisLabel,
  valueAxisLabel,
  showGrid = true,
  showLegend = true,
  showValueLabels = false,
  hideZeroValueLabels = false,
  isLegendInteractive = true,
  isAnimated = true,
  formatValue,
  onCategoryClick,
  emptyLabel = doNotTranslate('No data'),
  clickHintLabel = doNotTranslate('Click to see data'),
  previousLabel = doNotTranslate('Previous'),
  nextLabel = doNotTranslate('Next'),
  render,
  ref,
  className,
  ...props
}: LineChartProps) => {
  const theme = useTheme();
  const colorRegistry = createGraphColorRegistry(theme.color);
  const chartTheme = useLineChartTheme();
  const chartId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const {
    element: plotElement,
    ref: plotRef,
    width: chartWidth,
    height: chartHeight,
  } = useElementSize<HTMLDivElement>();

  const [tooltip, setTooltip] = useState<LineChartTooltipState | null>(null);
  const [crosshairX, setCrosshairX] = useState<number | null>(null);

  const data = useMemo(
    () => convertRowsToLineSeries({ data: rows, categoryKey, series }),
    [rows, categoryKey, series],
  );

  const legend = useChartLegendState({
    itemIds: series.map(({ key }) => key),
    isInteractive: isLegendInteractive,
  });

  const { enrichedSeries, nivoData, colors, legendItems, visibleData } =
    useLineChartData({
      data,
      colorRegistry,
      id: chartId,
      chartColor: color,
      hiddenKeys: legend.hiddenIds,
    });

  const { formatAxisValue, formatLabelValue, formatTooltipValue } =
    getChartValueFormatters(formatValue);

  const calculatedValueRange =
    calculateValueRangeFromLineChartSeries(visibleData);

  const hasNoData =
    visibleData.length === 0 ||
    visibleData.every((lineSeries) => lineSeries.data.length === 0);

  const { effectiveMinimumValue, effectiveMaximumValue } =
    computeEffectiveValueRange({
      calculatedMinimum: calculatedValueRange.minimum,
      calculatedMaximum: calculatedValueRange.maximum,
      rangeMin: valueAxisMin,
      rangeMax: valueAxisMax,
    });

  const hideTooltip = useDelayedCallback(() => {
    setTooltip(null);
    setCrosshairX(null);
  }, TOOLTIP_HIDE_DELAY_MS);

  const {
    margins,
    axisBottomConfiguration,
    axisLeftConfiguration,
    valueTickValues,
    valueDomain,
  } = getLineChartLayout({
    axisTheme: chartTheme.axis,
    chartWidth,
    data,
    xAxisLabel: categoryAxisLabel,
    yAxisLabel: valueAxisLabel,
    formatValue: formatAxisValue,
    effectiveMinimumValue,
    effectiveMaximumValue,
  });

  const handlePointClick = isDefined(onCategoryClick)
    ? (point: Point<LineSeries>) =>
        onCategoryClick(String((point.data as LineChartDataPoint).x))
    : undefined;

  const handleSliceHover = (sliceData: SliceHoverData) => {
    const slice: SliceTooltipProps<LineSeries>['slice'] = {
      id: String(sliceData.nearestSlice.xValue ?? ''),
      x: sliceData.nearestSlice.x,
      y: sliceData.mouseY,
      x0: sliceData.nearestSlice.x,
      y0: 0,
      width: 0,
      height: 0,
      points: sliceData.nearestSlice.points,
    };

    hideTooltip.cancel();
    setCrosshairX(sliceData.sliceX);
    setTooltip({
      slice,
      offsetLeft: sliceData.nearestSlice.x + margins.left,
      offsetTop: sliceData.mouseY + margins.top,
      highlightedSeriesId: String(sliceData.closestPoint.seriesId),
    });
  };

  const PointLabelsLayer = (layerProps: LineLayerProps) =>
    hasNoData ? null : (
      <CustomPointLabelsLayer
        points={layerProps.points}
        formatValue={formatLabelValue}
        offset={8}
        groupMode={stacked ? 'stacked' : undefined}
        omitNullValues={hideZeroValueLabels}
        enablePointLabel={showValueLabels}
      />
    );

  const CrosshairLayer = (layerProps: LineLayerProps) =>
    hasNoData ? null : (
      <CustomCrosshairLayer
        crosshairX={crosshairX}
        points={layerProps.points}
        innerHeight={layerProps.innerHeight}
        innerWidth={layerProps.innerWidth}
        marginLeft={margins.left}
        marginTop={margins.top}
        onSliceHover={handleSliceHover}
        onSliceClick={
          isDefined(handlePointClick)
            ? (sliceData) => handlePointClick(sliceData.closestPoint)
            : undefined
        }
        onRectLeave={hideTooltip.schedule}
      />
    );

  const StackedAreasLayer = (layerProps: LineLayerProps) =>
    hasNoData ? null : (
      <CustomStackedAreasLayer
        series={layerProps.series}
        innerHeight={layerProps.innerHeight}
        enrichedSeries={enrichedSeries}
        enableArea={showArea}
        yScale={layerProps.yScale}
        isStacked={stacked}
      />
    );

  const LinesLayer = (layerProps: LineLayerProps) =>
    hasNoData ? null : (
      <CustomLinesLayer
        series={layerProps.series}
        lineGenerator={layerProps.lineGenerator}
        lineWidth={layerProps.lineWidth}
      />
    );

  const NoDataLayerWrapper = (layerProps: LineLayerProps) => (
    <NoDataLayer
      innerWidth={layerProps.innerWidth}
      innerHeight={layerProps.innerHeight}
      hasNoData={hasNoData}
    />
  );

  const labels = useMemo(
    () => ({ emptyLabel, clickHintLabel, previousLabel, nextLabel }),
    [emptyLabel, clickHintLabel, previousLabel, nextLabel],
  );

  return useRender({
    render,
    ref,
    props: {
      ...props,
      className: clsx(styles.root, className),
      children: (
        <ChartLabelsContext.Provider value={labels}>
          <ChartHighlightedLegendIdContext.Provider
            value={legend.highlightedId}
          >
            <div
              ref={plotRef}
              className={styles.plotArea}
              onMouseLeave={hideTooltip.schedule}
            >
              <div className={styles.plotLayer}>
                {chartWidth > 0 && chartHeight > 0 && (
                  <Line
                    width={chartWidth}
                    height={chartHeight}
                    role="presentation"
                    data={nivoData}
                    margin={{
                      top: margins.top,
                      right: margins.right,
                      bottom: margins.bottom,
                      left: margins.left,
                    }}
                    animate={isAnimated}
                    motionConfig={CHART_MOTION_CONFIG}
                    xScale={{ type: 'point' }}
                    yScale={{
                      type: 'linear',
                      min: valueDomain.min,
                      max: valueDomain.max,
                      stacked,
                      clamp: true,
                    }}
                    curve="monotoneX"
                    lineWidth={2}
                    enablePoints
                    pointSize={0}
                    enablePointLabel={false}
                    pointBorderWidth={0}
                    colors={colors}
                    axisTop={null}
                    axisRight={null}
                    axisBottom={axisBottomConfiguration}
                    axisLeft={{ ...axisLeftConfiguration, tickSize: 0 }}
                    enableGridX={false}
                    enableGridY={showGrid}
                    gridXValues={axisBottomConfiguration.tickValues}
                    gridYValues={valueTickValues}
                    enableSlices="x"
                    sliceTooltip={() => null}
                    tooltip={() => null}
                    layers={[
                      'grid',
                      'markers',
                      'axes',
                      StackedAreasLayer,
                      LinesLayer,
                      CrosshairLayer,
                      'points',
                      PointLabelsLayer,
                      'legends',
                      NoDataLayerWrapper,
                    ]}
                    theme={chartTheme}
                  />
                )}
              </div>
            </div>
            <LineChartTooltip
              tooltip={tooltip}
              boundary={plotElement}
              enrichedSeries={enrichedSeries}
              formatValue={formatTooltipValue}
              isStacked={stacked}
              onPointClick={handlePointClick}
              onMouseEnter={hideTooltip.cancel}
              onMouseLeave={hideTooltip.schedule}
            />
            {showLegend && data.length > 0 && (
              <ChartLegend
                items={legendItems}
                hiddenIds={legend.hiddenIds}
                isInteractive={isLegendInteractive}
                onToggle={legend.toggle}
                onHighlight={legend.highlight}
              />
            )}
          </ChartHighlightedLegendIdContext.Provider>
        </ChartLabelsContext.Provider>
      ),
    },
  });
};
