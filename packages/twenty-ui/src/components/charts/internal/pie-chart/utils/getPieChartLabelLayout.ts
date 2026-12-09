import {
  PIE_CHART_LABEL_DIAGONAL_LENGTH_PX,
  PIE_CHART_LABEL_MAX_SIDE_MARGIN_RATIO,
  PIE_CHART_LABEL_STRAIGHT_LENGTH_PX,
  PIE_CHART_LABEL_TEXT_GAP_PX,
  PIE_CHART_LABEL_VERTICAL_MARGIN_PX,
} from '@ui/components/charts/internal/pie-chart/constants/PieChartLabelLayout';

const LINK_WIDTH_PX =
  PIE_CHART_LABEL_DIAGONAL_LENGTH_PX +
  PIE_CHART_LABEL_STRAIGHT_LENGTH_PX +
  PIE_CHART_LABEL_TEXT_GAP_PX;

type GetPieChartLabelLayoutParams = {
  labelWidths: number[];
  plotWidth: number;
  plotHeight: number;
};

export const getPieChartLabelLayout = ({
  labelWidths,
  plotWidth,
  plotHeight,
}: GetPieChartLabelLayoutParams) => {
  const widestLabelWidth = Math.max(0, ...labelWidths);
  const sideMargin = Math.min(
    LINK_WIDTH_PX + Math.ceil(widestLabelWidth),
    Math.max(
      LINK_WIDTH_PX,
      Math.floor(plotWidth * PIE_CHART_LABEL_MAX_SIDE_MARGIN_RATIO),
    ),
  );

  const ringRadius =
    Math.max(
      0,
      Math.min(
        plotWidth - 2 * sideMargin,
        plotHeight - 2 * PIE_CHART_LABEL_VERTICAL_MARGIN_PX,
      ),
    ) / 2;

  // Mirrors nivo's arc link: a diagonal out of the ring at the slice's middle
  // angle (0 at twelve o'clock), then a horizontal segment towards the edge.
  const getMaxLabelWidth = (midAngle: number) =>
    Math.max(
      0,
      plotWidth / 2 -
        Math.abs(Math.sin(midAngle)) *
          (ringRadius + PIE_CHART_LABEL_DIAGONAL_LENGTH_PX) -
        PIE_CHART_LABEL_STRAIGHT_LENGTH_PX -
        PIE_CHART_LABEL_TEXT_GAP_PX,
    );

  return {
    margin: {
      top: PIE_CHART_LABEL_VERTICAL_MARGIN_PX,
      right: sideMargin,
      bottom: PIE_CHART_LABEL_VERTICAL_MARGIN_PX,
      left: sideMargin,
    },
    getMaxLabelWidth,
  };
};
