import { COMMON_CHART_CONSTANTS } from '@ui/components/charts/internal/constants/CommonChartConstants';
import { TEXT_MARGIN_EXTRAS } from '@ui/components/charts/internal/constants/TextMarginExtras';

export const computeMaxLabelLengthForMargin = ({
  marginSize,
  axisFontSize,
  axisTitleWidth = 0,
}: {
  marginSize: number;
  axisFontSize: number;
  axisTitleWidth?: number;
}): number => {
  const characterWidth =
    axisFontSize *
    COMMON_CHART_CONSTANTS.HORIZONTAL_LABEL_CHARACTER_WIDTH_RATIO;
  const availableWidth =
    marginSize -
    axisTitleWidth -
    (COMMON_CHART_CONSTANTS.TICK_PADDING + TEXT_MARGIN_EXTRAS.tickPaddingExtra);
  const calculatedLength = Math.max(
    COMMON_CHART_CONSTANTS.TICK_MINIMUM_NUMBER_OF_DISPLAYED_CHARACTERS,
    Math.floor(availableWidth / characterWidth),
  );

  return calculatedLength;
};
