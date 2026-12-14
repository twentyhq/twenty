import { ChartDataLabel } from '@ui/components/charts/internal/components/ChartDataLabel';
import { computeLineChartGroupedLabels } from '@ui/components/charts/internal/line-chart/utils/computeLineChartGroupedLabels';
import { computeLineChartStackedLabels } from '@ui/components/charts/internal/line-chart/utils/computeLineChartStackedLabels';
import { filterLineChartLabelsToFit } from '@ui/components/charts/internal/line-chart/utils/filterLineChartLabelsToFit';
import { type LineCustomSvgLayerProps, type LineSeries } from '@nivo/line';

type CustomPointLabelsLayerProps = Pick<
  LineCustomSvgLayerProps<LineSeries>,
  'points'
> & {
  formatValue?: (value: number) => string;
  offset?: number;
  groupMode?: 'stacked';
  omitNullValues?: boolean;
  enablePointLabel: boolean;
};

export const CustomPointLabelsLayer = ({
  points,
  formatValue,
  offset = 0,
  groupMode,
  omitNullValues = false,
  enablePointLabel,
}: CustomPointLabelsLayerProps) => {
  if (!enablePointLabel) {
    return null;
  }

  const lineChartLabels =
    groupMode === 'stacked'
      ? computeLineChartStackedLabels(points)
      : computeLineChartGroupedLabels(points);

  const nonNullLineChartLabels = omitNullValues
    ? lineChartLabels.filter((label) => label.value !== 0)
    : lineChartLabels;

  const lineChartLabelsToRender = filterLineChartLabelsToFit({
    labels: nonNullLineChartLabels,
    formatValue,
  });

  return (
    <>
      {lineChartLabelsToRender.map((lineChartLabel) => (
        <ChartDataLabel
          key={lineChartLabel.key}
          label={lineChartLabel}
          formatValue={formatValue}
          offset={offset}
          isVerticalLayout={true}
        />
      ))}
    </>
  );
};
