import { type ComputedDatum } from '@nivo/pie';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';

type GetPieChartFormattedValueParams = {
  datum: ComputedDatum<PieChartDataItemWithColor>;
  enrichedData: PieChartEnrichedData[];
  formatValue: (value: number) => string;
};

export const getPieChartFormattedValue = ({
  datum,
  enrichedData,
  formatValue,
}: GetPieChartFormattedValueParams): string | null => {
  const item = enrichedData.find(
    (enrichedDataItem) => enrichedDataItem.key === datum.data.key,
  );
  if (!isDefined(item)) {
    return null;
  }

  return `${formatValue(item.value)} (${item.percentage.toFixed(1)}%)`;
};
