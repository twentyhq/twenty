import { type ComputedDatum } from '@nivo/pie';

import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';

export type PieChartTooltipState = {
  datum: ComputedDatum<PieChartDataItemWithColor>;
  offsetLeft: number;
  offsetTop: number;
};
