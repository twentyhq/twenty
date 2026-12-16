import { ChartFloatingTooltip } from '@ui/components/charts/internal/components/ChartFloatingTooltip';
import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarChartSliceHoverData } from '@ui/components/charts/internal/bar-chart/types/BarChartSliceHoverData';
import { getBarChartTooltipData } from '@ui/components/charts/internal/bar-chart/utils/getBarChartTooltipData';
import { createVirtualElementFromContainerOffset } from '@ui/components/charts/internal/utils/createVirtualElementFromContainerOffset';
import { isDefined } from '@ui/utilities/utils/isDefined';

type BarChartTooltipProps = {
  tooltip: BarChartSliceHoverData | null;
  boundary: HTMLElement | null;
  dataByIndexValue: Map<string, BarChartDatum>;
  enrichedKeys: BarChartEnrichedKey[];
  formatValue: (value: number) => string;
  onSliceClick?: (slice: BarChartSlice) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export const BarChartTooltip = ({
  tooltip,
  boundary,
  dataByIndexValue,
  enrichedKeys,
  formatValue,
  onSliceClick,
  onMouseEnter,
  onMouseLeave,
}: BarChartTooltipProps) => {
  if (!isDefined(boundary)) {
    return null;
  }

  const tooltipData = isDefined(tooltip)
    ? getBarChartTooltipData({
        slice: tooltip.slice,
        dataByIndexValue,
        enrichedKeys,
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
      tooltipOffsetFromAnchorInPx={BAR_CHART_CONSTANTS.TOOLTIP_OFFSET_PX}
      items={tooltipData?.tooltipItems ?? []}
      indexLabel={tooltipData?.indexLabel}
      onClick={
        isDefined(onSliceClick) && isDefined(tooltip)
          ? () => onSliceClick(tooltip.slice)
          : undefined
      }
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
};
