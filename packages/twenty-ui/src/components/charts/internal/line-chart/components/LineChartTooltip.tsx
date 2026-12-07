import { type LineSeries, type Point } from '@nivo/line';

import { ChartFloatingTooltip } from '@ui/components/charts/internal/components/ChartFloatingTooltip';
import { LINE_CHART_CONSTANTS } from '@ui/components/charts/internal/line-chart/constants/LineChartConstants';
import { type LineChartEnrichedSeries } from '@ui/components/charts/internal/line-chart/types/LineChartEnrichedSeries';
import { type LineChartTooltipState } from '@ui/components/charts/internal/line-chart/types/LineChartTooltipState';
import { getLineChartTooltipData } from '@ui/components/charts/internal/line-chart/utils/getLineChartTooltipData';
import { createVirtualElementFromContainerOffset } from '@ui/components/charts/internal/utils/createVirtualElementFromContainerOffset';
import { isDefined } from '@ui/utilities/utils/isDefined';

type LineChartTooltipProps = {
  tooltip: LineChartTooltipState | null;
  boundary: HTMLElement | null;
  enrichedSeries: LineChartEnrichedSeries[];
  formatValue: (value: number) => string;
  isStacked: boolean;
  onPointClick?: (point: Point<LineSeries>) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export const LineChartTooltip = ({
  tooltip,
  boundary,
  enrichedSeries,
  formatValue,
  isStacked,
  onPointClick,
  onMouseEnter,
  onMouseLeave,
}: LineChartTooltipProps) => {
  if (!isDefined(boundary)) {
    return null;
  }

  const highlightedPoint = tooltip?.slice.points.find(
    (point) => String(point.seriesId) === tooltip.highlightedSeriesId,
  );

  const tooltipData = isDefined(tooltip)
    ? getLineChartTooltipData({
        slice: tooltip.slice,
        enrichedSeries,
        formatValue,
        isStacked,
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
      tooltipOffsetFromAnchorInPx={LINE_CHART_CONSTANTS.TOOLTIP_OFFSET_PX}
      items={tooltipData?.items ?? []}
      indexLabel={tooltipData?.indexLabel}
      highlightedKey={tooltip?.highlightedSeriesId}
      onClick={
        isDefined(onPointClick)
          ? () => {
              if (isDefined(highlightedPoint)) {
                onPointClick(highlightedPoint);
              }
            }
          : undefined
      }
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
};
