import { useRender } from '@base-ui/react/use-render';
import { useStableCallback } from '@base-ui/utils/useStableCallback';
import { Pie, type ComputedDatum, type PieCustomLayerProps } from '@nivo/pie';
import { clsx } from 'clsx';
import { type MouseEvent, useCallback, useId, useMemo, useState } from 'react';

import { type PieChartProps } from '@ui/components/charts/PieChart/types/PieChartProps';
import { ChartLegend } from '@ui/components/charts/internal/components/ChartLegend';
import rootStyles from '@ui/components/charts/internal/components/ChartRoot.module.scss';
import { CHART_MOTION_CONFIG } from '@ui/components/charts/internal/constants/ChartMotionConfig';
import { ChartHighlightedLegendIdContext } from '@ui/components/charts/internal/contexts/ChartHighlightedLegendIdContext';
import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useChartLegendState } from '@ui/components/charts/internal/hooks/useChartLegendState';
import { useElementSize } from '@ui/components/charts/internal/hooks/useElementSize';
import { CustomArcsLayer } from '@ui/components/charts/internal/pie-chart/components/CustomArcsLayer';
import { PieChartCenter } from '@ui/components/charts/internal/pie-chart/components/PieChartCenter';
import { PieChartTooltip } from '@ui/components/charts/internal/pie-chart/components/PieChartTooltip';
import { PIE_CHART_LABEL_SKIP_ANGLE_DEGREES } from '@ui/components/charts/internal/pie-chart/constants/PieChartLabelSkipAngleDegrees';
import { PIE_CHART_MARGINS } from '@ui/components/charts/internal/pie-chart/constants/PieChartMargins';
import { usePieChartData } from '@ui/components/charts/internal/pie-chart/hooks/usePieChartData';
import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartTooltipState } from '@ui/components/charts/internal/pie-chart/types/PieChartTooltipState';
import { getPieChartArcLinkLabel } from '@ui/components/charts/internal/pie-chart/utils/getPieChartArcLinkLabel';
import { createGraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/utils/createGraphColorRegistry';
import { getChartValueFormatters } from '@ui/components/charts/internal/utils/getChartValueFormatters';
import { themeCssVariables, useTheme } from '@ui/theme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './PieChart.module.scss';

const EMPTY_STATE_DATA: PieChartDataItemWithColor[] = [
  { key: 'empty', value: 1 },
];

export const PieChart = ({
  data: slices,
  color,
  centerValue,
  centerLabel,
  showLegend = true,
  showValueLabels = false,
  showCategoryLabels = false,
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
}: PieChartProps) => {
  const theme = useTheme();
  const colorRegistry = createGraphColorRegistry(theme.color);
  const chartId = useId();
  const {
    element: plotElement,
    ref: plotRef,
    width: plotWidth,
    height: plotHeight,
  } = useElementSize<HTMLDivElement>();

  const [tooltip, setTooltip] = useState<PieChartTooltipState | null>(null);

  const data = useMemo(
    () =>
      slices.map(({ category, value, color: sliceColor }) => ({
        key: category,
        value,
        color: sliceColor,
      })),
    [slices],
  );

  const legend = useChartLegendState({
    itemIds: data.map(({ key }) => key),
    isInteractive: isLegendInteractive,
  });

  const { enrichedData, legendItems } = usePieChartData({
    data,
    colorRegistry,
    chartColor: color,
    hiddenKeys: legend.hiddenIds,
  });

  const { formatLabelValue, formatTooltipValue } =
    getChartValueFormatters(formatValue);

  const hasNoData =
    enrichedData.length === 0 || enrichedData.every(({ value }) => value === 0);

  const handleSliceMove = useStableCallback(
    (
      datum: ComputedDatum<PieChartDataItemWithColor>,
      event: MouseEvent<SVGElement>,
    ) => {
      if (!isDefined(plotElement)) {
        return;
      }

      const plotRect = plotElement.getBoundingClientRect();

      setTooltip({
        datum,
        offsetLeft: event.clientX - plotRect.left,
        offsetTop: event.clientY - plotRect.top,
      });
    },
  );

  const handleSliceLeave = useStableCallback(() => setTooltip(null));

  const handleArcClick = useStableCallback((datum: PieChartDataItemWithColor) =>
    onCategoryClick?.(datum.key),
  );

  const isClickable = isDefined(onCategoryClick);
  const handleSliceClick = isClickable ? handleArcClick : undefined;

  const chartData = hasNoData ? EMPTY_STATE_DATA : enrichedData;
  const chartColors = hasNoData
    ? [themeCssVariables.background.tertiary]
    : enrichedData.map((item) => item.colorScheme.solid);
  const padAngle = hasNoData || enrichedData.length <= 1 ? 0 : 0.4;
  const showArcLinkLabels =
    (showValueLabels || showCategoryLabels) && !hasNoData;

  // A stable layer keeps nivo from remounting the arcs and replaying their transition.
  const ArcsLayer = useCallback(
    (layerProps: PieCustomLayerProps<PieChartDataItemWithColor>) => (
      <CustomArcsLayer
        dataWithArc={layerProps.dataWithArc}
        arcGenerator={layerProps.arcGenerator}
        centerX={layerProps.centerX}
        centerY={layerProps.centerY}
        padAngle={padAngle}
        onMouseMove={hasNoData ? undefined : handleSliceMove}
        onMouseLeave={hasNoData ? undefined : handleSliceLeave}
        onClick={
          hasNoData || !isClickable
            ? undefined
            : (datum) => handleArcClick(datum.data)
        }
      />
    ),
    [
      hasNoData,
      padAngle,
      isClickable,
      handleSliceMove,
      handleSliceLeave,
      handleArcClick,
    ],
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
      className: clsx(rootStyles.root, className),
      children: (
        <ChartLabelsContext.Provider value={labels}>
          <ChartHighlightedLegendIdContext.Provider
            value={legend.highlightedId}
          >
            <div
              ref={plotRef}
              className={rootStyles.plotArea}
              data-clickable-target={
                !hasNoData && isClickable ? 'arcs' : undefined
              }
              onMouseLeave={handleSliceLeave}
            >
              <div
                className={styles.pie}
                data-empty={hasNoData ? '' : undefined}
              >
                {plotWidth > 0 && plotHeight > 0 && (
                  <Pie
                    width={plotWidth}
                    height={plotHeight}
                    role="presentation"
                    data={chartData}
                    margin={showArcLinkLabels ? PIE_CHART_MARGINS : {}}
                    innerRadius={0.8}
                    colors={chartColors}
                    animate={isAnimated}
                    motionConfig={CHART_MOTION_CONFIG}
                    enableArcLinkLabels={showArcLinkLabels}
                    enableArcLabels={false}
                    tooltip={() => null}
                    layers={[ArcsLayer, 'arcLinkLabels']}
                    id={(datum: PieChartDataItemWithColor) =>
                      `${chartId}:${datum.key}`
                    }
                    arcLinkLabel={(
                      datum: ComputedDatum<PieChartDataItemWithColor>,
                    ) =>
                      getPieChartArcLinkLabel({
                        datum,
                        enrichedData,
                        formatValue: formatLabelValue,
                        showCategoryLabels,
                        showValueLabels,
                      })
                    }
                    arcLinkLabelsSkipAngle={PIE_CHART_LABEL_SKIP_ANGLE_DEGREES}
                    arcLinkLabelsDiagonalLength={10}
                    arcLinkLabelsStraightLength={10}
                    arcLinkLabelsTextColor={themeCssVariables.font.color.light}
                    arcLinkLabelsColor={themeCssVariables.font.color.extraLight}
                    theme={{
                      labels: {
                        text: {
                          fontSize: themeCssVariables.font.size.sm,
                          fontWeight: themeCssVariables.font.weight.medium,
                        },
                      },
                    }}
                  />
                )}
                <PieChartCenter
                  value={centerValue}
                  label={centerLabel}
                  hasNoData={hasNoData}
                />
              </div>
            </div>
            <PieChartTooltip
              tooltip={tooltip}
              boundary={plotElement}
              enrichedData={enrichedData}
              formatValue={formatTooltipValue}
              onSliceClick={handleSliceClick}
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
