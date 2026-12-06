import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { TEXT_MARGIN_EXTRAS } from '@ui/components/charts/internal/constants/TextMarginExtras';
import { estimateLineHeight } from '@ui/components/charts/internal/utils/estimateLineHeight';
import { estimateRotatedHeight } from '@ui/components/charts/internal/utils/estimateRotatedHeight';
import { getMaxLabelLength } from '@ui/components/charts/internal/utils/getMaxLabelLength';

export const computeBottomLegendOffsetFromText = ({
  tickLabels,
  tickFontSize,
  tickRotation,
}: {
  tickLabels?: string[];
  tickFontSize: number;
  tickRotation: number;
}) => {
  if (!tickLabels || tickLabels.length === 0) {
    const extraSpacing =
      tickRotation === 0 ? TEXT_MARGIN_EXTRAS.bottomTickExtraNonRotated : 0;
    return Math.ceil(
      tickFontSize +
        COMMON_CHART_CONSTANTS.TICK_PADDING +
        TEXT_MARGIN_EXTRAS.tickPaddingExtra +
        extraSpacing,
    );
  }

  const effectiveMaxLabelLength = getMaxLabelLength(tickLabels);
  const bottomTickHeight =
    tickRotation !== 0
      ? estimateRotatedHeight(
          effectiveMaxLabelLength,
          tickFontSize,
          tickRotation,
        )
      : estimateLineHeight(tickFontSize);
  const effectiveTickHeight =
    bottomTickHeight > 0 ? bottomTickHeight : tickFontSize;
  const extraSpacing =
    tickRotation === 0 ? TEXT_MARGIN_EXTRAS.bottomTickExtraNonRotated : 0;

  return Math.ceil(
    effectiveTickHeight +
      COMMON_CHART_CONSTANTS.TICK_PADDING +
      TEXT_MARGIN_EXTRAS.tickPaddingExtra +
      extraSpacing,
  );
};
