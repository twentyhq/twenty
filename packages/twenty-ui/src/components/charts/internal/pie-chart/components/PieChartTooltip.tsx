import { ChartFloatingTooltip } from '@ui/components/charts/internal/components/ChartFloatingTooltip';
import { PIE_CHART_TOOLTIP_OFFSET_PX } from '@ui/components/charts/internal/pie-chart/constants/PieChartTooltipOffsetPx';
import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { type PieChartTooltipState } from '@ui/components/charts/internal/pie-chart/types/PieChartTooltipState';
import { getPieChartTooltipData } from '@ui/components/charts/internal/pie-chart/utils/getPieChartTooltipData';
import { createVirtualElementFromContainerOffset } from '@ui/components/charts/internal/utils/createVirtualElementFromContainerOffset';
import { isDefined } from '@ui/utilities/utils/isDefined';

type PieChartTooltipProps = {
  tooltip: PieChartTooltipState | null;
  boundary: HTMLElement | null;
  enrichedData: PieChartEnrichedData[];
  formatValue: (value: number) => string;
  onSliceClick?: (datum: PieChartDataItemWithColor) => void;
};

export const PieChartTooltip = ({
  tooltip,
  boundary,
  enrichedData,
  formatValue,
  onSliceClick,
}: PieChartTooltipProps) => {
  if (!isDefined(boundary)) {
    return null;
  }

  const tooltipData = isDefined(tooltip)
    ? getPieChartTooltipData({
        datum: tooltip.datum,
        enrichedData,
        formatValue,
      })
    : null;

  const reference = isDefined(tooltip)
    ? createVirtualElementFromContainerOffset(
        boundary,
        tooltip.offsetLeft,
        tooltip.offsetTop,
      )
    : null;

  return (
    <ChartFloatingTooltip
      reference={reference}
      boundary={boundary}
      tooltipOffsetFromAnchorInPx={PIE_CHART_TOOLTIP_OFFSET_PX}
      items={isDefined(tooltipData) ? [tooltipData.tooltipItem] : []}
      disablePointerEvents
      onClick={
        isDefined(onSliceClick) && isDefined(tooltip)
          ? () => onSliceClick(tooltip.datum.data)
          : undefined
      }
    />
  );
};
