import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { computeBarChartCategoryTickValues } from '@ui/components/charts/internal/bar-chart/utils/computeBarChartCategoryTickValues';
import { computeBarChartValueTickCount } from '@ui/components/charts/internal/bar-chart/utils/computeBarChartValueTickCount';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { computeMaxLabelLengthForMargin } from '@ui/components/charts/internal/utils/computeMaxLabelLengthForMargin';
import { getTickRotationConfig } from '@ui/components/charts/internal/utils/getTickRotationConfig';
import { type BarChartLayout } from '@ui/components/charts/BarChart/types/BarChartLayout';

export type BarChartTickConfig = {
  categoryTickValues: (string | number)[];
  numberOfValueTicks: number;
  maxBottomAxisTickLabelLength: number;
  maxLeftAxisTickLabelLength: number;
  bottomAxisTickRotation: number;
};

export const getBarChartTickConfig = ({
  width,
  height,
  data,
  indexBy,
  axisFontSize,
  layout,
  margins,
  leftAxisTitleWidth,
}: {
  width: number;
  height: number;
  data: BarChartDatum[];
  indexBy: string;
  axisFontSize: number;
  layout: BarChartLayout;
  margins: ChartMargins;
  leftAxisTitleWidth: number;
}): BarChartTickConfig => {
  const clampValueTickCount = (tickCount: number) =>
    Math.min(
      BAR_CHART_CONSTANTS.MAXIMUM_VALUE_TICK_COUNT,
      Math.max(BAR_CHART_CONSTANTS.MINIMUM_VALUE_TICK_COUNT, tickCount),
    );

  const categoryTickValues = computeBarChartCategoryTickValues({
    axisSize: layout === 'vertical' ? width : height,
    axisFontSize,
    data,
    indexBy,
    margins,
    layout,
  });

  const availableWidth = width - (margins.left + margins.right);
  const availableHeight = height - (margins.top + margins.bottom);

  const numberOfValueTicks = clampValueTickCount(
    computeBarChartValueTickCount({
      axisSize: layout === 'vertical' ? availableHeight : availableWidth,
      axisFontSize,
      layout,
    }),
  );

  const bottomTickCount =
    layout === 'vertical' ? categoryTickValues.length : numberOfValueTicks;
  const widthPerBottomTick =
    bottomTickCount > 0 && availableWidth > 0
      ? availableWidth / bottomTickCount
      : 0;

  const tickRotationConfig = getTickRotationConfig({
    widthPerTick: widthPerBottomTick,
    axisFontSize,
  });

  const maxLeftAxisTickLabelLength = computeMaxLabelLengthForMargin({
    marginSize: margins.left,
    axisFontSize,
    axisTitleWidth: leftAxisTitleWidth,
  });

  return {
    categoryTickValues,
    numberOfValueTicks,
    maxBottomAxisTickLabelLength: tickRotationConfig.maxLabelLength,
    maxLeftAxisTickLabelLength,
    bottomAxisTickRotation: tickRotationConfig.tickRotation,
  };
};
