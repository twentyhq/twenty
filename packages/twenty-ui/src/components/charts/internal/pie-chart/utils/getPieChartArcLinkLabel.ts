import { isDefined } from '@ui/utilities/utils/isDefined';

import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';

type GetPieChartArcLinkLabelParams = {
  item: PieChartEnrichedData;
  formatValue: (value: number) => string;
  showCategoryLabels: boolean;
  showValueLabels: boolean;
};

export const getPieChartArcLinkLabel = ({
  item,
  formatValue,
  showCategoryLabels,
  showValueLabels,
}: GetPieChartArcLinkLabelParams): string => {
  const category = showCategoryLabels ? item.key : undefined;
  const formattedValue = showValueLabels
    ? `${formatValue(item.value)} (${item.percentage.toFixed(1)}%)`
    : undefined;

  return [category, formattedValue].filter(isDefined).join(' · ');
};
