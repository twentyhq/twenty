import { type ChartTooltipItem } from '@ui/components/charts/internal/components/ChartTooltip';
import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { type ComputedDatum } from '@nivo/pie';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { getPieChartFormattedValue } from './getPieChartFormattedValue';

type GetPieChartTooltipDataParams = {
  datum: ComputedDatum<PieChartDataItemWithColor>;
  enrichedData: PieChartEnrichedData[];
  formatValue: (value: number) => string;
};

export const getPieChartTooltipData = ({
  datum,
  enrichedData,
  formatValue,
}: GetPieChartTooltipDataParams): {
  tooltipItem: ChartTooltipItem;
} | null => {
  const item = enrichedData.find(
    (enrichedDataItem) => enrichedDataItem.key === datum.data.key,
  );
  if (!isDefined(item)) {
    return null;
  }

  const formattedValue = getPieChartFormattedValue({
    datum,
    enrichedData,
    formatValue,
  });
  if (!isDefined(formattedValue)) {
    return null;
  }

  return {
    tooltipItem: {
      key: item.key,
      label: item.key,
      formattedValue,
      value: item.value,
      dotColor: item.colorScheme.solid,
    },
  };
};
