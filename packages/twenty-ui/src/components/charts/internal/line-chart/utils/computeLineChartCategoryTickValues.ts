import { isNumber, isString } from '@sniptt/guards';

import { LINE_CHART_CONSTANTS } from '@ui/components/charts/internal/line-chart/constants/LineChartConstants';
import { type LineChartSeriesWithColor } from '@ui/components/charts/internal/line-chart/types/LineChartSeriesWithColor';
import { computeChartCategoryTickValues } from '@ui/components/charts/internal/utils/computeChartCategoryTickValues';
import { isDefined } from '@ui/utilities/utils/isDefined';

export const computeLineChartCategoryTickValues = ({
  width,
  data,
  marginLeft,
  marginRight,
}: {
  width: number;
  data: LineChartSeriesWithColor[];
  marginLeft: number;
  marginRight: number;
}): (string | number)[] => {
  const firstSeries = data[0];

  if (!isDefined(firstSeries) || firstSeries.data.length === 0) {
    return [];
  }

  const values = firstSeries.data.map((point) => {
    const value = point.x;
    return isNumber(value) || isString(value) ? value : String(value);
  });

  const availableWidth = width - (marginLeft + marginRight);

  const dataPointCount = firstSeries.data.length;
  const widthPerTick = dataPointCount > 0 ? availableWidth / dataPointCount : 0;

  return computeChartCategoryTickValues({
    availableSize: availableWidth,
    minimumSizePerTick: LINE_CHART_CONSTANTS.MINIMUM_WIDTH_PER_TICK,
    values,
    widthPerTick,
  });
};
