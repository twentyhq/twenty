import { ChartDataLabel } from '@ui/components/charts/internal/components/ChartDataLabel';
import { type BarChartLabelData } from '@ui/components/charts/internal/bar-chart/types/BarChartLabelData';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { computeBarChartGroupedLabels } from '@ui/components/charts/internal/bar-chart/utils/computeBarChartGroupedLabels';
import { computeBarChartStackedLabels } from '@ui/components/charts/internal/bar-chart/utils/computeBarChartStackedLabels';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { type GraphLabelData } from '@ui/components/charts/internal/types/GraphLabelData';
import styles from '@ui/components/charts/internal/chart-core/layers/ChartLayers.module.scss';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

type BarChartTotalsLayerProps = {
  bars: BarPosition[];
  margins: ChartMargins;
  chartWidth: number;
  chartHeight: number;
  formatValue?: (value: number) => string;
  offset?: number;
  layout?: BarChartLayout;
  groupMode?: 'grouped' | 'stacked';
  omitNullValues?: boolean;
  showValues: boolean;
};

const convertToGraphLabelData = (
  barChartLabel: BarChartLabelData,
  isVerticalLayout: boolean,
): GraphLabelData => {
  return {
    key: barChartLabel.key,
    value: barChartLabel.value,
    x: isVerticalLayout ? barChartLabel.verticalX : barChartLabel.horizontalX,
    y: isVerticalLayout ? barChartLabel.verticalY : barChartLabel.horizontalY,
    shouldRenderBelow: barChartLabel.shouldRenderBelow,
  };
};

export const BarChartTotalsLayer = ({
  bars,
  margins,
  chartWidth,
  chartHeight,
  formatValue,
  offset = 0,
  layout = 'vertical',
  groupMode = 'grouped',
  omitNullValues = false,
  showValues,
}: BarChartTotalsLayerProps) => {
  if (!showValues || bars.length === 0) {
    return null;
  }

  const isVerticalLayout = layout === 'vertical';

  const barChartLabels =
    groupMode === 'stacked'
      ? computeBarChartStackedLabels(bars)
      : computeBarChartGroupedLabels(bars);

  const barChartLabelsToRender = omitNullValues
    ? barChartLabels.filter((label) => label.value !== 0)
    : barChartLabels;

  return (
    <svg className={styles.labels} width={chartWidth} height={chartHeight}>
      <g transform={`translate(${margins.left}, ${margins.top})`}>
        {barChartLabelsToRender.map((barChartLabel) => {
          const graphLabel = convertToGraphLabelData(
            barChartLabel,
            isVerticalLayout,
          );

          return (
            <ChartDataLabel
              key={graphLabel.key}
              label={graphLabel}
              formatValue={formatValue}
              offset={offset}
              isVerticalLayout={isVerticalLayout}
            />
          );
        })}
      </g>
    </svg>
  );
};
