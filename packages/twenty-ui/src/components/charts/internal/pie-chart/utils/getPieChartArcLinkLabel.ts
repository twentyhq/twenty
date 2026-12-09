import { type ComputedDatum } from '@nivo/pie';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { getPieChartFormattedValue } from '@ui/components/charts/internal/pie-chart/utils/getPieChartFormattedValue';

type GetPieChartArcLinkLabelParams = {
  datum: ComputedDatum<PieChartDataItemWithColor>;
  enrichedData: PieChartEnrichedData[];
  formatValue: (value: number) => string;
  showCategoryLabels: boolean;
  showValueLabels: boolean;
};

export const getPieChartArcLinkLabel = ({
  datum,
  enrichedData,
  formatValue,
  showCategoryLabels,
  showValueLabels,
}: GetPieChartArcLinkLabelParams): string => {
  const category = showCategoryLabels ? datum.data.key : undefined;
  const formattedValue = showValueLabels
    ? (getPieChartFormattedValue({ datum, enrichedData, formatValue }) ??
      datum.data.value.toString())
    : undefined;

  return [category, formattedValue].filter(isDefined).join(' · ');
};
