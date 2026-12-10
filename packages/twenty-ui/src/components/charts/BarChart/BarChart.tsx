import { useRender } from '@base-ui/react/use-render';
import { isNumber } from '@sniptt/guards';
import { clsx } from 'clsx';
import { useMemo, useState } from 'react';

import { type BarChartProps } from '@ui/components/charts/BarChart/types/BarChartProps';
import { BarChartPlot } from '@ui/components/charts/internal/bar-chart/components/BarChartPlot';
import { BarChartTooltip } from '@ui/components/charts/internal/bar-chart/components/BarChartTooltip';
import { useBarChartData } from '@ui/components/charts/internal/bar-chart/hooks/useBarChartData';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarChartSliceHoverData } from '@ui/components/charts/internal/bar-chart/types/BarChartSliceHoverData';
import { calculateStackedBarChartValueRange } from '@ui/components/charts/internal/bar-chart/utils/calculateStackedBarChartValueRange';
import { calculateValueRangeFromBarChartKeys } from '@ui/components/charts/internal/bar-chart/utils/calculateValueRangeFromBarChartKeys';
import { ChartLegend } from '@ui/components/charts/internal/components/ChartLegend';
import styles from '@ui/components/charts/internal/components/ChartRoot.module.scss';
import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useChartLegendState } from '@ui/components/charts/internal/hooks/useChartLegendState';
import { useDelayedCallback } from '@ui/components/charts/internal/hooks/useDelayedCallback';
import { useElementSize } from '@ui/components/charts/internal/hooks/useElementSize';
import { computeEffectiveValueRange } from '@ui/components/charts/internal/utils/computeEffectiveValueRange';
import { createGraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/utils/createGraphColorRegistry';
import { getChartValueFormatters } from '@ui/components/charts/internal/utils/getChartValueFormatters';
import { useTheme } from '@ui/theme';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

const TOOLTIP_HIDE_DELAY_MS = 300;

export const BarChart = ({
  data,
  categoryKey,
  series,
  layout = 'vertical',
  stacked = false,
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
}: BarChartProps) => {
  const theme = useTheme();
  const colorRegistry = createGraphColorRegistry(theme.color);
  const {
    element: plotElement,
    ref: plotRef,
    width: chartWidth,
    height: chartHeight,
  } = useElementSize<HTMLDivElement>();

  const [tooltip, setTooltip] = useState<BarChartSliceHoverData | null>(null);

  const legend = useChartLegendState({
    itemIds: series.map(({ key }) => key),
    isInteractive: isLegendInteractive,
  });

  const { enrichedKeysMap, enrichedKeys, legendItems, visibleKeys } =
    useBarChartData({
      series,
      colorRegistry,
      chartColor: color,
      hiddenKeys: legend.hiddenIds,
    });

  const { formatAxisValue, formatLabelValue, formatTooltipValue } =
    getChartValueFormatters(formatValue);

  const groupMode = stacked ? 'stacked' : 'grouped';
  const isVertical = layout === 'vertical';

  const orderedKeys =
    stacked && isVertical ? [...visibleKeys].reverse() : visibleKeys;

  const calculatedValueRange = stacked
    ? calculateStackedBarChartValueRange(data, visibleKeys)
    : calculateValueRangeFromBarChartKeys(data, visibleKeys);

  const hasNoData = data.length === 0 || visibleKeys.length === 0;

  const { effectiveMinimumValue, effectiveMaximumValue } =
    computeEffectiveValueRange({
      calculatedMaximum: calculatedValueRange.maximum,
      calculatedMinimum: calculatedValueRange.minimum,
      rangeMax: valueAxisMax,
      rangeMin: valueAxisMin,
    });

  const hasExplicitRangeBounds =
    isDefined(valueAxisMin) || isDefined(valueAxisMax);

  const rightTickLabels =
    hasExplicitRangeBounds && showValueLabels && !isVertical
      ? data.flatMap((row) =>
          visibleKeys
            .map((key) => row[key])
            .filter(isNumber)
            .map(formatLabelValue),
        )
      : undefined;

  const dataByIndexValue = useMemo(
    () => new Map(data.map((row) => [String(row[categoryKey]), row])),
    [data, categoryKey],
  );

  const hideTooltip = useDelayedCallback(
    () => setTooltip(null),
    TOOLTIP_HIDE_DELAY_MS,
  );

  const handleSliceHover = (sliceData: BarChartSliceHoverData | null) => {
    if (!isDefined(sliceData)) {
      hideTooltip.schedule();
      return;
    }

    hideTooltip.cancel();
    setTooltip(sliceData);
  };

  const handleSliceClick = isDefined(onCategoryClick)
    ? (slice: BarChartSlice) => onCategoryClick(slice.indexValue)
    : undefined;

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
          <div
            ref={plotRef}
            className={styles.plotArea}
            data-clickable-target={
              isDefined(onCategoryClick) ? 'canvas' : undefined
            }
          >
            {chartWidth > 0 && chartHeight > 0 && (
              <BarChartPlot
                allowDataTransitions={isAnimated}
                axisConfig={{
                  showGrid,
                  xAxisLabel: isVertical ? categoryAxisLabel : valueAxisLabel,
                  yAxisLabel: isVertical ? valueAxisLabel : categoryAxisLabel,
                }}
                chartHeight={chartHeight}
                chartWidth={chartWidth}
                data={data}
                dataLabelsConfig={{
                  omitNullValues: hideZeroValueLabels,
                  show: showValueLabels,
                }}
                effectiveValueRange={{
                  maximum: effectiveMaximumValue,
                  minimum: effectiveMinimumValue,
                }}
                hasExplicitRangeBounds={hasExplicitRangeBounds}
                enrichedKeysMap={enrichedKeysMap}
                formatAxisValue={formatAxisValue}
                formatLabelValue={formatLabelValue}
                highlightedLegendId={legend.highlightedId}
                rightTickLabels={rightTickLabels}
                groupMode={groupMode}
                hasNoData={hasNoData}
                hoveredSliceIndexValue={tooltip?.slice.indexValue ?? null}
                indexBy={categoryKey}
                keys={orderedKeys}
                layout={layout}
                onSliceClick={handleSliceClick}
                onSliceHover={handleSliceHover}
                onSliceLeave={hideTooltip.schedule}
              />
            )}
          </div>
          <BarChartTooltip
            tooltip={tooltip}
            boundary={plotElement}
            dataByIndexValue={dataByIndexValue}
            enrichedKeys={enrichedKeys}
            formatValue={formatTooltipValue}
            onMouseEnter={hideTooltip.cancel}
            onMouseLeave={hideTooltip.schedule}
            onSliceClick={handleSliceClick}
          />
          {showLegend && data.length > 0 && series.length > 0 && (
            <ChartLegend
              items={legendItems}
              hiddenIds={legend.hiddenIds}
              isInteractive={isLegendInteractive}
              onToggle={legend.toggle}
              onHighlight={legend.highlight}
            />
          )}
        </ChartLabelsContext.Provider>
      ),
    },
  });
};
