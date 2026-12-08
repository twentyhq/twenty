import { AxisLayer } from '@ui/components/charts/internal/chart-core/layers/AxisLayer';
import { type AxisLayerConfig } from '@ui/components/charts/internal/chart-core/types/AxisLayerConfig';
import { NoDataLayer } from '@ui/components/charts/internal/components/NoDataLayer';
import { BarChartBaseLayer } from '@ui/components/charts/internal/bar-chart/components/BarChartBaseLayer';
import { BarChartHoverLayer } from '@ui/components/charts/internal/bar-chart/components/BarChartHoverLayer';
import { BarChartTotalsLayer } from '@ui/components/charts/internal/bar-chart/components/BarChartTotalsLayer';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import styles from '@ui/components/charts/internal/chart-core/layers/ChartLayers.module.scss';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type BarChartLayersProps = {
  allowDataTransitions: boolean;
  axisBottomTickRotation: number;
  axisConfig: AxisLayerConfig;
  bars: BarPosition[];
  categoryValues: (string | number)[];
  categoryTickValues: (string | number)[];
  chartHeight: number;
  chartWidth: number;
  formatBottomTick: (value: string | number) => string;
  formatLeftTick: (value: string | number) => string;
  formatValue: (value: number) => string;
  groupMode: 'grouped' | 'stacked';
  hasNegativeValues: boolean;
  hasNoData: boolean;
  highlightedLegendId: string | null;
  hoveredSlice: BarChartSlice | null;
  innerHeight: number;
  innerWidth: number;
  labelBars: BarPosition[];
  layout: BarChartLayout;
  margins: ChartMargins;
  omitNullValues: boolean;
  offset: number;
  showGrid: boolean;
  showValues: boolean;
  valueDomain: { min: number; max: number };
  valueTickValues: number[];
  xAxisLabel?: string;
  yAxisLabel?: string;
};

export const BarChartLayers = ({
  allowDataTransitions,
  axisBottomTickRotation,
  axisConfig,
  bars,
  categoryValues,
  categoryTickValues,
  chartHeight,
  chartWidth,
  formatBottomTick,
  formatLeftTick,
  formatValue,
  groupMode,
  hasNegativeValues,
  hasNoData,
  highlightedLegendId,
  hoveredSlice,
  innerHeight,
  innerWidth,
  labelBars,
  layout,
  margins,
  omitNullValues,
  offset,
  showGrid,
  showValues,
  valueDomain,
  valueTickValues,
  xAxisLabel,
  yAxisLabel,
}: BarChartLayersProps) => {
  return (
    <>
      <BarChartHoverLayer
        hoveredSlice={hoveredSlice}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        layout={layout}
        margins={margins}
      />
      <BarChartBaseLayer
        bars={bars}
        highlightedLegendId={highlightedLegendId}
        showGrid={showGrid}
        valueDomain={valueDomain}
        valueTickValues={valueTickValues}
        allowDataTransitions={allowDataTransitions}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        layout={layout}
        margins={margins}
      />
      <AxisLayer
        bottomAxisTickRotation={axisBottomTickRotation}
        categoryValues={categoryValues}
        categoryTickValues={categoryTickValues}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        formatBottomTick={formatBottomTick}
        formatLeftTick={formatLeftTick}
        hasNegativeValues={hasNegativeValues}
        isVertical={layout === 'vertical'}
        margins={margins}
        axisConfig={axisConfig}
        valueDomain={valueDomain}
        valueTickValues={valueTickValues}
        xAxisLabel={xAxisLabel}
        yAxisLabel={yAxisLabel}
      />
      <BarChartTotalsLayer
        bars={labelBars}
        chartHeight={chartHeight}
        chartWidth={chartWidth}
        formatValue={formatValue}
        groupMode={groupMode}
        layout={layout}
        margins={margins}
        offset={offset}
        omitNullValues={omitNullValues}
        showValues={showValues}
      />
      {hasNoData && (
        <svg className={styles.overlay}>
          <g transform={`translate(${margins.left}, ${margins.top})`}>
            <NoDataLayer
              hasNoData={hasNoData}
              innerHeight={innerHeight}
              innerWidth={innerWidth}
            />
          </g>
        </svg>
      )}
    </>
  );
};
