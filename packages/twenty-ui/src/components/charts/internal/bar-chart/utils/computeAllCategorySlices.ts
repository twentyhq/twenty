import { computeBandScale } from '@ui/components/charts/internal/chart-core/utils/computeBandScale';
import { BAR_CHART_CONSTANTS } from '@ui/components/charts/internal/bar-chart/constants/BarChartConstants';
import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartSlice } from '@ui/components/charts/internal/bar-chart/types/BarChartSlice';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { type ChartMargins } from '@ui/components/charts/internal/types/ChartMargins';
import { isDefined } from '@ui/utilities/utils/isDefined';

export const computeAllCategorySlices = ({
  data,
  indexBy,
  bars,
  isVerticalLayout,
  chartWidth,
  chartHeight,
  margins,
}: {
  data: BarChartDatum[];
  indexBy: string;
  bars: BarPosition[];
  isVerticalLayout: boolean;
  chartWidth: number;
  chartHeight: number;
  margins: ChartMargins;
}): BarChartSlice[] => {
  if (data.length === 0) {
    return [];
  }

  const innerWidth = chartWidth - margins.left - margins.right;
  const innerHeight = chartHeight - margins.top - margins.bottom;
  const categoryAxisLength = isVerticalLayout ? innerWidth : innerHeight;
  const dataLength = data.length;

  const {
    step: categoryStep,
    bandwidth: categoryWidth,
    offset: outerPadding,
  } = computeBandScale({
    axisLength: categoryAxisLength,
    count: dataLength,
    padding: BAR_CHART_CONSTANTS.OUTER_PADDING_RATIO,
    outerPaddingPx: BAR_CHART_CONSTANTS.OUTER_PADDING_PX,
  });

  const barsByIndexValue = new Map<string, BarPosition[]>();
  for (const bar of bars) {
    const existingBars = barsByIndexValue.get(bar.indexValue);
    if (isDefined(existingBars)) {
      existingBars.push(bar);
    } else {
      barsByIndexValue.set(bar.indexValue, [bar]);
    }
  }

  const slices: BarChartSlice[] = [];

  for (let dataIndex = 0; dataIndex < dataLength; dataIndex++) {
    const dataPoint = data[dataIndex];
    if (!isDefined(dataPoint)) {
      continue;
    }
    const indexValue = String(dataPoint[indexBy]);

    const effectiveIndex = isVerticalLayout
      ? dataIndex
      : dataLength - 1 - dataIndex;
    const categoryStart = outerPadding + effectiveIndex * categoryStep;
    const sliceLeft = categoryStart;
    const sliceRight = categoryStart + categoryWidth;
    const sliceCenter = (sliceLeft + sliceRight) / 2;

    const barsForCategory = barsByIndexValue.get(indexValue) ?? [];

    slices.push({
      indexValue,
      bars: barsForCategory,
      sliceLeft,
      sliceRight,
      sliceCenter,
    });
  }

  return slices;
};
